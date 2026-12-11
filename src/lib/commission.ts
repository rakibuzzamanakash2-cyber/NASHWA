// The Nashwa fee: a percent of the product total of each delivered order.
// The site has a default; an admin can give any shop its own rate, or 0 for none.

export const DEFAULT_COMMISSION_FALLBACK = 5;
export const MAX_COMMISSION = 50;

// A rate from 0 to 50 with at most two decimals, like 2 or 3.5
export function readPercent(value: unknown): number | null {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > MAX_COMMISSION) return null;
  if (Math.round(n * 100) !== n * 100) return null;
  return n;
}

export function feeFor(productTotal: number, percent: number): number {
  return Math.round(productTotal * percent) / 100;
}

// The rate a shop pays now, in SQL (alias is the shop table)
export function rateSql(alias = "s") {
  return `COALESCE(${alias}.commission_percent,
    (SELECT value::numeric FROM platform_setting WHERE key = 'default_commission_percent'),
    ${DEFAULT_COMMISSION_FALLBACK})`;
}

export const DEFAULT_RATE_SQL = `COALESCE((SELECT value::numeric FROM platform_setting WHERE key = 'default_commission_percent'), ${DEFAULT_COMMISSION_FALLBACK})`;

// "5%", "2.5%"
export function percentText(n: number | string) {
  return `${Number(Number(n).toFixed(2))}%`;
}
