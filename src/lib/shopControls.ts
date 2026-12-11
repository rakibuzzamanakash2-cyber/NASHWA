// Rules for the seller's own controls: holiday mode and stock.

// A shop is on a break while paused, until the day after its "back on" date
export function pausedSql(alias = "s") {
  return `(${alias}.is_paused AND (${alias}.paused_until IS NULL OR ${alias}.paused_until >= CURRENT_DATE))`;
}

export const PAUSE_NOTE_MAX = 200;
export const STOCK_MAX = 100000;

// Empty means "not counting stock"; otherwise a whole number from 0
export function readStock(value: unknown): { ok: true; stock: number | null } | { ok: false } {
  if (value === null || value === undefined || value === "") return { ok: true, stock: null };
  const n = typeof value === "string" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > STOCK_MAX) return { ok: false };
  return { ok: true, stock: n };
}

// "Back on" date: today or later, at most a year ahead, as YYYY-MM-DD
export function readBackOn(value: unknown, today = new Date()): { ok: true; date: string | null } | { ok: false } {
  if (value === null || value === undefined || value === "") return { ok: true, date: null };
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return { ok: false };
  const day = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value) return { ok: false };
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (day.getTime() < start || day.getTime() > start + 366 * 86400000) return { ok: false };
  return { ok: true, date: value };
}

// What a buyer sees about stock on a product
export function stockState(stock: number | null | undefined): "untracked" | "soldOut" | "few" | "plenty" {
  if (stock === null || stock === undefined) return "untracked";
  if (stock <= 0) return "soldOut";
  if (stock <= 5) return "few";
  return "plenty";
}

// "12 Jan" in the reader's language, for a YYYY-MM-DD date
export function backOnText(date: string, lang: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" });
}
