"use client";

import Link from "next/link";
import SalesReportView, { BarList } from "@/components/sales/SalesReportView";
import { useT } from "@/i18n/client";
import { categoryName } from "@/i18n/category";
import { taka } from "@/lib/taka";
import type { PlatformReport } from "@/lib/salesReport";

// The admin's report for the whole site: the seller report's numbers for every
// shop together, plus Nashwa's own money and who sold, where and what
export default function AdminSalesClient() {
  const t = useT();
  return (
    <SalesReportView<PlatformReport>
      endpoint={(range) => `/admin/api/sales-report?range=${range}`}
      title={t.adminSales.title}
      intro={t.adminSales.intro}
      fileName="nashwa-all-sales"
      extraTiles={({ platform: { money } }) => [
        { label: t.adminSales.collected, value: taka(money.collected), extra: t.adminSales.collectedNote },
        { label: t.adminSales.owed, value: taka(money.owed), extra: t.adminSales.shopsOwing(money.shopsOwing) },
        { label: t.adminSales.activeShops, value: String(money.activeShops), extra: t.adminSales.newShops(money.newShops) },
        { label: t.adminSales.newPeople, value: String(money.newPeople), extra: t.adminSales.newPeopleNote },
      ]}
      more={({ platform }) => (
        <>
          <ShopsTable shops={platform.shops} />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <BarList
              title={t.adminSales.byUniversity}
              rows={platform.universities.map((u) => ({
                key: u.universityUid ?? "none",
                name: u.name ?? t.adminSales.noUniversity,
                value: u.sales,
                note: t.adminSales.uniLine(u.orders, u.shops),
              }))}
            />
            <BarList
              title={t.adminSales.byCategory}
              rows={platform.categories.map((c) => ({
                key: c.category,
                name: categoryName(t, c.category),
                value: c.sales,
                note: t.sales.sold(c.quantity),
              }))}
            />
          </div>
        </>
      )}
      extraCsv={({ platform }) => [
        [t.adminSales.shop, t.sales.delivered, `${t.sales.sales} (BDT)`, `${t.adminSales.fee} (BDT)`, `${t.adminSales.owes} (BDT)`],
        ...platform.shops.map((s) => [s.shopName, s.orders, s.sales, s.fee, s.owes]),
        [],
        [t.adminSales.university, t.sales.delivered, `${t.sales.sales} (BDT)`],
        ...platform.universities.map((u) => [u.name ?? t.adminSales.noUniversity, u.orders, u.sales]),
        [],
        [t.adminSales.category, t.sales.quantity, `${t.sales.sales} (BDT)`],
        ...platform.categories.map((c) => [categoryName(t, c.category), c.quantity, c.sales]),
      ]}
    />
  );
}

// The shops that sold the most, each opening its own report
function ShopsTable({ shops }: { shops: PlatformReport["platform"]["shops"] }) {
  const t = useT();
  return (
    <section className="card overflow-hidden">
      <div className="border-b border-line px-4 py-3">
        <h2 className="text-base font-bold">{t.adminSales.byShop}</h2>
        <p className="text-xs text-muted">{t.adminSales.byShopNote}</p>
      </div>
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full min-w-[34rem] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2 font-normal">{t.adminSales.shop}</th>
              <th className="px-4 py-2 text-right font-normal">{t.sales.ordersCol}</th>
              <th className="px-4 py-2 text-right font-normal">{t.sales.sales}</th>
              <th className="px-4 py-2 text-right font-normal">{t.adminSales.fee}</th>
              <th className="px-4 py-2 text-right font-normal">{t.adminSales.owes}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shops.map((shop) => (
              <tr key={shop.shopUid}>
                <td className="px-4 py-2.5">
                  <Link href={`/admin/sales/${shop.shopUid}`} className="font-semibold text-brand hover:underline">
                    {shop.shopName}
                  </Link>
                  {shop.blocked && <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-2xs text-red-700">{t.adminSales.blocked}</span>}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">{shop.orders}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{taka(shop.sales)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{taka(shop.fee)}</td>
                <td className={`px-4 py-2.5 text-right tabular-nums ${shop.owes > 0 ? "font-semibold" : "text-muted"}`}>{taka(shop.owes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
