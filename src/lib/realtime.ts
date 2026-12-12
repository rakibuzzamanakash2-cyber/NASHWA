import Ably from "ably";

// Live updates through Ably. Two kinds of channel:
//   user:<uid>     private: notifications and chat messages for one person
//   product:<id>   public: live likes and comments on one product
// Without ABLY_API_KEY nothing is sent; pages fall back to checking now and then.

let rest: Ably.Rest | null = null;

function client(): Ably.Rest | null {
  const key = process.env.ABLY_API_KEY;
  if (!key) return null;
  // ABLY_TEST_HOST: for checks on your own computer only, sends to a pretend
  // Ably (like localhost:4999). Ignored on the real site.
  const testHost = process.env.NODE_ENV !== "production" ? process.env.ABLY_TEST_HOST : undefined;
  rest ??= new Ably.Rest(
    testHost
      ? { key, restHost: testHost.split(":")[0], port: Number(testHost.split(":")[1] ?? 80), tls: false, useBinaryProtocol: false }
      : { key },
  );
  return rest;
}

export function realtimeEnabled() {
  return !!process.env.ABLY_API_KEY;
}

export const userChannel = (uid: string) => `user:${uid}`;
export const productChannel = (productUid: string) => `product:${productUid}`;
export const postChannel = (postUid: string) => `post:${postUid}`;

const SEND_TIMEOUT_MS = 2500;

// Sends one event. Never throws: a missed live update must not break the
// request that caused it, and the page loads fresh data anyway.
export async function publish(channel: string, event: string, data: unknown): Promise<void> {
  const ably = client();
  if (!ably) return;
  try {
    await Promise.race([
      ably.channels.get(channel).publish(event, data),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timed out")), SEND_TIMEOUT_MS)),
    ]);
  } catch (error) {
    console.error(`Live update to ${channel} failed:`, error instanceof Error ? error.message : error);
  }
}

export function publishToUser(uid: string | null | undefined, event: string, data: unknown) {
  return uid ? publish(userChannel(uid), event, data) : Promise.resolve();
}

// What a signed-in person may listen to: their own channel, and public
// product and community post channels
export function capabilityFor(uid: string) {
  return { [userChannel(uid)]: ["subscribe"], "product:*": ["subscribe"], "post:*": ["subscribe"] } as Record<string, Ably.capabilityOp[]>;
}

export async function tokenRequestFor(uid: string) {
  const ably = client();
  if (!ably) return null;
  return ably.auth.createTokenRequest({ clientId: uid, capability: capabilityFor(uid), ttl: 60 * 60 * 1000 });
}
