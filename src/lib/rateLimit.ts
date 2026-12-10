// Counts requests in memory. The app runs as one server (server.js), so this
// is enough. If it ever runs on several servers, move the counts to Redis.
type Entry = { count: number; resetAt: number };

const globalStore = globalThis as unknown as { rateLimits?: Map<string, Entry> };
const entries = (globalStore.rateLimits ??= new Map<string, Entry>());

const MINUTE = 60 * 1000;

function current(key: string): Entry | undefined {
  const entry = entries.get(key);
  if (entry && Date.now() >= entry.resetAt) {
    entries.delete(key);
    return undefined;
  }
  return entry;
}

export function isLimited(key: string, max: number): boolean {
  return (current(key)?.count ?? 0) >= max;
}

export function countRequest(key: string, minutes: number) {
  if (entries.size > 10_000) {
    for (const oldKey of entries.keys()) current(oldKey);
  }
  const entry = current(key);
  if (entry) entry.count += 1;
  else entries.set(key, { count: 1, resetAt: Date.now() + minutes * MINUTE });
}

export function clearLimit(key: string) {
  entries.delete(key);
}

// Returns false when the limit is reached, otherwise counts this request
export function takeRequest(key: string, max: number, minutes: number): boolean {
  if (isLimited(key, max)) return false;
  countRequest(key, minutes);
  return true;
}

export function getIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

// At most 3 emailed codes per address every 10 minutes
export function canSendCode(email: string): boolean {
  return takeRequest(`code:${email.toLowerCase()}`, 3, 10);
}

export const TOO_MANY_CODES = "Too many codes requested. Please wait 10 minutes and try again.";
export const TOO_MANY_LOGINS = "Too many failed attempts. Please wait 15 minutes and try again.";
