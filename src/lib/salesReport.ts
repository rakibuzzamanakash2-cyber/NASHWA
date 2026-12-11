// Shared by the sales report API and the dashboard's Sales tab.

export const REPORT_RANGES = ["7d", "30d", "12m"] as const;
export type ReportRange = (typeof REPORT_RANGES)[number];

export function toReportRange(value: string | null | undefined): ReportRange {
  return REPORT_RANGES.includes(value as ReportRange) ? (value as ReportRange) : "30d";
}

// How many bars a range has, and whether each bar is a day or a month
export const RANGE_SHAPE: Record<ReportRange, { buckets: number; unit: "day" | "month" }> = {
  "7d": { buckets: 7, unit: "day" },
  "30d": { buckets: 30, unit: "day" },
  "12m": { buckets: 12, unit: "month" },
};

export type SalesPoint = {
  date: string; // YYYY-MM-DD in Dhaka time: the day, or the first day of the month
  sales: number; // product total of delivered orders placed that day or month
  orders: number; // delivered orders placed that day or month
};

export type SalesSummary = {
  sales: number;
  orders: number;
  cancelled: number;
  allOrders: number; // every order placed in the period, whatever happened to it
  fee: number; // Nashwa's 5% on the delivered orders
  customers: number;
  previous: { sales: number; orders: number };
};

export type TopProduct = {
  productUid: string | null;
  title: string;
  quantity: number;
  sales: number;
  shopName?: string; // only in the site-wide report
};

export type SalesReport = {
  range: ReportRange;
  points: SalesPoint[];
  summary: SalesSummary;
  topProducts: TopProduct[];
};

// What only the admin's whole-site report has
export type PlatformExtras = {
  shops: { shopUid: string; shopName: string; blocked: boolean; sales: number; orders: number; fee: number; owes: number }[];
  universities: { universityUid: string | null; name: string | null; sales: number; orders: number; shops: number }[];
  categories: { category: string; sales: number; quantity: number }[];
  money: {
    collected: number; // fee payments approved in the period
    owed: number; // all shops' unpaid fees right now
    shopsOwing: number;
    activeShops: number; // shops with a delivered order in the period
    newShops: number;
    newPeople: number;
  };
};

export type PlatformReport = SalesReport & { platform: PlatformExtras };

// Change against the period before, as a whole percent. Null when there is
// nothing to compare with (the period before had no sales).
export function percentChange(now: number, before: number): number | null {
  if (before <= 0) return null;
  return Math.round(((now - before) / before) * 100);
}

// The share of orders that were cancelled, as a whole percent
export function cancelRate(cancelled: number, allOrders: number): number {
  return allOrders > 0 ? Math.round((cancelled / allOrders) * 100) : 0;
}

// Round numbers for the chart's side axis: 0 and three steps above the top bar
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0];
  const rough = max / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power;
  return [0, step, step * 2, step * 3];
}

// Short money for the chart: in full under 10,000, then 10K, 21.5K
export function shortTaka(value: number): string {
  if (value < 10000) return `৳${Math.round(value).toLocaleString("en-US")}`;
  return `৳${Number((value / 1000).toFixed(1))}K`;
}

// A spreadsheet-ready file of the report's rows. A cell that starts with
// = + - or @ is prefixed with ' so spreadsheet apps don't run it as a formula.
export function toCsv(rows: (string | number)[][]): string {
  const cell = (value: string | number) => {
    let text = String(value);
    if (typeof value === "string" && /^[=+\-@]/.test(text)) text = `'${text}`;
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(cell).join(",")).join("\n");
}
