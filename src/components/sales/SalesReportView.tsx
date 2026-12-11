"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChartColumn, Download, TrendingDown, TrendingUp } from "@mynaui/icons-react";
import { btnPlain } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { useLang, useT } from "@/i18n/client";
import { dateLocale, type Lang } from "@/i18n/types";
import {
  REPORT_RANGES,
  RANGE_SHAPE,
  axisTicks,
  cancelRate,
  percentChange,
  shortTaka,
  toCsv,
  type ReportRange,
  type SalesPoint,
  type SalesReport,
} from "@/lib/salesReport";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";

// Short money for the chart: in full under 10,000, then 10K, 21.5K
const axisMoney = shortTaka;

const PLOT_HEIGHT = 176; // px, the bars' area; the date row sits below it

// "2026-12-05" is a calendar day; format it as one, in any time zone
function formatDay(date: string, lang: Lang, options: Intl.DateTimeFormatOptions) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(dateLocale(lang), { ...options, timeZone: "UTC" });
}


export type Tile = { label: string; value: string; note?: ReactNode; extra?: string };

type Props<R extends SalesReport> = {
  /** The API address for a range */
  endpoint: (range: ReportRange) => string;
  title: string;
  intro: string;
  /** Name used in the CSV file name */
  fileName?: string;
  /** More number tiles after the four standard ones */
  extraTiles?: (report: R) => Tile[];
  /** More sections under the chart */
  more?: (report: R) => ReactNode;
  /** More CSV rows after the standard ones */
  extraCsv?: (report: R) => (string | number)[][];
};

// The sales report screen: range switch, numbers, chart, best sellers and CSV.
// The seller's Sales tab and the admin's reports all show it.
export default function SalesReportView<R extends SalesReport = SalesReport>({
  endpoint,
  title,
  intro,
  fileName = "nashwa-sales",
  extraTiles,
  more,
  extraCsv,
}: Props<R>) {
  const t = useT();
  const [range, setRange] = useState<ReportRange>("30d");
  const [report, setReport] = useState<R | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [asTable, setAsTable] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // An answer for a range the seller has already left is dropped
    let current = true;
    fetch(endpoint(range))
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<R>;
      })
      .then((data) => {
        if (current) setReport(data);
      })
      .catch(() => {
        if (current) setFailed(true);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
    // endpoint is rebuilt on every render; the range and attempt decide a new fetch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, attempt]);

  const reload = (next: ReportRange) => {
    setLoading(true);
    setFailed(false);
    if (next === range) setAttempt((n) => n + 1);
    else setRange(next);
  };

  const rangeName = { "7d": t.sales.range7d, "30d": t.sales.range30d, "12m": t.sales.range12m };
  const byMonth = RANGE_SHAPE[range].unit === "month";

  const downloadCsv = () => {
    if (!report) return;
    const rows: (string | number)[][] = [
      [byMonth ? t.sales.month : t.sales.date, `${t.sales.sales} (BDT)`, t.sales.delivered],
      ...report.points.map((point) => [point.date.slice(0, byMonth ? 7 : 10), point.sales, point.orders]),
      [],
      [t.sales.product, t.sales.quantity, `${t.sales.sales} (BDT)`],
      ...report.topProducts.map((product) => [product.title, product.quantity, product.sales]),
      ...(extraCsv ? [[], ...extraCsv(report)] : []),
    ];
    // The mark at the start tells Excel the file is UTF-8, so Bangla shows right
    const blob = new Blob([`﻿${toCsv(rows)}`], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${fileName}-${range}-${report.points.at(-1)?.date ?? "report"}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <>
      <TabHeader title={title} text={intro}>
        <button type="button" onClick={downloadCsv} disabled={!report || report.summary.orders === 0} className={btnPlain}>
          <Download size={18} /> {t.sales.download}
        </button>
      </TabHeader>

      {/* Filters scope everything below: one row, above the numbers */}
      <div role="radiogroup" aria-label={t.sales.rangeLabel} className="flex w-fit gap-1 rounded-xl border border-line bg-white p-1">
        {REPORT_RANGES.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={range === option}
            onClick={() => option !== range && reload(option)}
            className={`min-h-9 rounded-lg px-3.5 text-sm cursor-pointer transition-colors ${
              range === option ? "bg-brand font-semibold text-white" : "text-muted hover:bg-page hover:text-[#1a1a1a]"
            }`}
          >
            {rangeName[option]}
          </button>
        ))}
      </div>

      {!report && loading && <p className="card px-4 py-10 text-center text-sm text-muted" role="status">{t.sales.loading}</p>}

      {failed && (
        <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm" role="alert">
          <span>{t.sales.failed}</span>
          <button type="button" onClick={() => reload(range)} className={btnPlain}>{t.sales.retry}</button>
        </div>
      )}

      {report && (
        // While a new range loads, the old report stays in place, a little faded
        <div className={`flex flex-col gap-4 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <Numbers report={report} extra={extraTiles?.(report) ?? []} />
          {report.summary.orders === 0 ? (
            <div className="card flex flex-col items-center gap-1 px-4 py-12 text-center">
              <ChartColumn size={32} stroke={1.25} className="text-muted" />
              <p className="font-semibold">{t.sales.emptyTitle}</p>
              <p className="text-sm text-muted">{t.sales.emptyText}</p>
            </div>
          ) : (
            <div className="grid items-start gap-4 lg:grid-cols-[1fr_20rem]">
              <section className="card overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <h2 className="text-base font-bold">{byMonth ? t.sales.perMonth : t.sales.perDay}</h2>
                  <button type="button" onClick={() => setAsTable((v) => !v)} className="text-sm text-brand hover:underline cursor-pointer">
                    {asTable ? t.sales.showChart : t.sales.showTable}
                  </button>
                </div>
                {asTable ? <SalesTable points={report.points} byMonth={byMonth} /> : <SalesChart points={report.points} byMonth={byMonth} />}
              </section>
              <TopProducts report={report} />
            </div>
          )}
          {report.summary.orders > 0 && more?.(report)}
        </div>
      )}
    </>
  );
}

// Four numbers for the period, each with what it means next to it
function Numbers({ report, extra }: { report: SalesReport; extra: Tile[] }) {
  const t = useT();
  const { summary, range } = report;
  const average = summary.orders > 0 ? Math.round(summary.sales / summary.orders) : 0;

  const tiles: Tile[] = [
    { label: t.sales.sales, value: taka(summary.sales), note: <Change now={summary.sales} before={summary.previous.sales} range={range} />, extra: t.sales.fee(taka(summary.fee)) },
    { label: t.sales.delivered, value: String(summary.orders), note: <Change now={summary.orders} before={summary.previous.orders} range={range} />, extra: t.sales.customers(summary.customers) },
    { label: t.sales.average, value: taka(average) },
    { label: t.sales.cancelled, value: String(summary.cancelled), extra: t.sales.cancelShare(cancelRate(summary.cancelled, summary.allOrders)) },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[...tiles, ...extra].map((tile) => (
        <div key={tile.label} className="card flex flex-col gap-1 px-4 py-3.5">
          <dt className="text-xs text-muted">{tile.label}</dt>
          <dd className="text-2xl font-bold leading-tight">{tile.value}</dd>
          {tile.note && <dd className="text-xs">{tile.note}</dd>}
          {tile.extra && <dd className="text-xs text-muted">{tile.extra}</dd>}
        </div>
      ))}
    </dl>
  );
}

// Up is good for sales: green with an up arrow, red with a down arrow.
// The arrow and the words carry the meaning, not the color alone.
function Change({ now, before, range }: { now: number; before: number; range: ReportRange }) {
  const t = useT();
  const pct = percentChange(now, before);
  if (pct === null) return <span className="text-muted">{t.sales.nothingBefore(range)}</span>;
  const Icon = pct >= 0 ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 ${pct >= 0 ? "text-emerald-700" : "text-red-700"}`}>
      <Icon size={14} aria-hidden="true" /> {t.sales.vsBefore(pct, range)}
    </span>
  );
}

// One column per day (or month). Hover, tap or the arrow keys show a column's numbers.
function SalesChart({ points, byMonth }: { points: SalesPoint[]; byMonth: boolean }) {
  const t = useT();
  const lang = useLang();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...points.map((p) => p.sales));
  const ticks = axisTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const highest = points.findIndex((p) => p.sales === max);

  const shortLabel = (date: string) =>
    formatDay(date, lang, byMonth ? { month: "short" } : { day: "numeric", month: "short" });
  const longLabel = (date: string) =>
    formatDay(date, lang, byMonth ? { month: "long", year: "numeric" } : { weekday: "short", day: "numeric", month: "long" });
  // Dates under the columns: all of them when they fit, otherwise every 7th from today back
  const showDate = (i: number) => points.length <= 12 || (points.length - 1 - i) % 7 === 0;

  const onKey = (e: React.KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const last = points.length - 1;
    setActive((i) => {
      if (e.key === "Home") return 0;
      if (e.key === "End") return last;
      const start = i ?? last;
      return Math.min(last, Math.max(0, start + (e.key === "ArrowRight" ? 1 : -1)));
    });
  };

  const shown = active !== null ? points[active] : null;

  return (
    <div className="px-3 pb-3 pt-4 md:px-4">
      <div className="flex gap-2">
        {/* Side axis: round numbers, recessive */}
        <div className="relative w-14 shrink-0 text-right text-2xs text-muted" style={{ height: PLOT_HEIGHT }} aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2 tabular-nums" style={{ top: PLOT_HEIGHT - (tick / top) * PLOT_HEIGHT }}>
              {axisMoney(tick)}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          {/* Hairline gridlines */}
          <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: PLOT_HEIGHT }} aria-hidden="true">
            {ticks.map((tick) => (
              <div key={tick} className="absolute inset-x-0 border-t border-line" style={{ top: PLOT_HEIGHT - (tick / top) * PLOT_HEIGHT }} />
            ))}
          </div>

          <div
            role="group"
            tabIndex={0}
            aria-label={`${byMonth ? t.sales.perMonth : t.sales.perDay}. ${t.sales.chartHelp}`}
            onKeyDown={onKey}
            onBlur={() => setActive(null)}
            onMouseLeave={() => setActive(null)}
            className="relative flex items-end gap-0.5 rounded-sm"
            style={{ height: PLOT_HEIGHT }}
          >
            {points.map((point, i) => {
              const height = point.sales > 0 ? Math.max(3, (point.sales / top) * PLOT_HEIGHT) : 0;
              return (
                // The whole column band is the hover target, not just the bar
                <div
                  key={point.date}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => setActive(i)}
                  className="relative flex h-full flex-1 cursor-default items-end justify-center"
                >
                  {i === highest && point.sales > 0 && (
                    // Near either end the label lines up with the edge so it stays inside the chart
                    <span
                      className="pointer-events-none absolute whitespace-nowrap text-2xs font-semibold"
                      style={{ bottom: height + 3, ...(i < points.length * 0.15 ? { left: 0 } : i >= points.length * 0.85 ? { right: 0 } : {}) }}
                    >
                      {axisMoney(point.sales)}
                    </span>
                  )}
                  <div
                    className={`w-full max-w-6 rounded-t-[4px] transition-colors ${active === i ? "bg-brand-dark" : "bg-brand"}`}
                    style={{ height }}
                  />
                </div>
              );
            })}

            {shown && active !== null && (
              <div
                role="status"
                className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-md"
                style={{
                  left: `${Math.min(85, Math.max(15, ((active + 0.5) / points.length) * 100))}%`,
                  bottom: Math.min(PLOT_HEIGHT - 52, Math.max(8, (shown.sales / top) * PLOT_HEIGHT + 8)),
                }}
              >
                <p className="text-sm font-bold">{taka(shown.sales)}</p>
                <p>{t.sales.ordersCount(shown.orders)}</p>
                <p className="text-muted">{longLabel(shown.date)}</p>
              </div>
            )}
          </div>

          {/* Dates */}
          <div className="mt-1.5 flex gap-0.5 text-2xs text-muted" aria-hidden="true">
            {points.map((point, i) => (
              <span key={point.date} className="flex-1 overflow-visible whitespace-nowrap text-center">
                {showDate(i) ? shortLabel(point.date) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// The same numbers as a table, for reading exact values or with a screen reader
function SalesTable({ points, byMonth }: { points: SalesPoint[]; byMonth: boolean }) {
  const t = useT();
  const lang = useLang();
  return (
    <div className="max-h-80 overflow-y-auto custom-scrollbar">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-white text-left text-xs text-muted">
          <tr className="border-b border-line">
            <th className="px-4 py-2 font-normal">{byMonth ? t.sales.month : t.sales.date}</th>
            <th className="px-4 py-2 text-right font-normal">{t.sales.sales}</th>
            <th className="px-4 py-2 text-right font-normal">{t.sales.ordersCol}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {[...points].reverse().map((point) => (
            <tr key={point.date}>
              <td className="px-4 py-2">{formatDay(point.date, lang, byMonth ? { month: "long", year: "numeric" } : { day: "numeric", month: "short", year: "numeric" })}</td>
              <td className="px-4 py-2 text-right tabular-nums">{taka(point.sales)}</td>
              <td className="px-4 py-2 text-right tabular-nums">{point.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// The five products that brought in the most, each with a thin bar against the top one
function TopProducts({ report }: { report: SalesReport }) {
  const t = useT();
  const best = report.topProducts[0]?.sales || 1;
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-4 py-3 text-base font-bold">{t.sales.top}</h2>
      <ol className="divide-y divide-line">
        {report.topProducts.map((product, i) => (
          <li key={`${product.productUid ?? product.title}-${i}`} className="flex flex-col gap-1.5 px-4 py-3">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-semibold">{product.title}</span>
              <span className="shrink-0 font-semibold">{taka(product.sales)}</span>
            </div>
            <div className="h-2 rounded-full bg-brand/15" aria-hidden="true">
              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(2, (product.sales / best) * 100)}%` }} />
            </div>
            <span className="text-xs text-muted">
              {/* The site-wide list also says whose product it is */}
              {product.shopName ? `${product.shopName}, ${t.sales.sold(product.quantity)}` : t.sales.sold(product.quantity)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// A ranked list with a thin bar for each row against the top row: used for
// sales by university and by category
export function BarList({ title, rows }: { title: string; rows: { key: string; name: string; value: number; note?: string }[] }) {
  const top = rows[0]?.value || 1;
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-4 py-3 text-base font-bold">{title}</h2>
      <ol className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.key} className="flex flex-col gap-1.5 px-4 py-3">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-semibold">{row.name}</span>
              <span className="shrink-0 font-semibold">{taka(row.value)}</span>
            </div>
            <div className="h-2 rounded-full bg-brand/15" aria-hidden="true">
              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(2, (row.value / top) * 100)}%` }} />
            </div>
            {row.note && <span className="text-xs text-muted">{row.note}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
