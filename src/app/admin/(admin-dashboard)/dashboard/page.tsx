import AdminLogoutEverywhere from "@/app/admin/component/AdminLogoutEverywhere";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "@mynaui/icons-react";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { getWaitingCounts } from "@/app/admin/lib/waitingCounts";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { taka } from "@/lib/taka";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const t = await getT();
  const { admin, clearCookies } = await adminAuthMe();
  if (clearCookies) redirect("/api/clear-cookie?admin=1");
  if (!admin) redirect("/admin/login");

  const [waiting, totalsRes] = await Promise.all([
    getWaitingCounts(),
    pool.query(`
      SELECT (SELECT COUNT(*) FROM users WHERE role IN ('customer', 'seller'))::int AS people,
             (SELECT COUNT(*) FROM shop WHERE status = 'approved')::int AS shops,
             (SELECT COUNT(*) FROM order_request WHERE status = 'completed')::int AS delivered,
             (SELECT COALESCE(SUM(total_revenue), 0) FROM shop) AS sales,
             (SELECT COALESCE(SUM(platform_debt), 0) FROM shop) AS owed
    `),
  ]);
  const totals = totalsRes.rows[0];

  const tasks = [
    { count: waiting.shops, one: t.admin.shopWantsToOpen, many: t.admin.shopsWantToOpen, href: "/admin/shops" },
    { count: waiting.payments, one: t.admin.feePaymentToCheck, many: t.admin.feePaymentsToCheck, href: "/admin/payments" },
    { count: waiting.reports, one: t.admin.reportedProduct, many: t.admin.reportedProducts, href: "/admin/reports" },
    { count: waiting.universities, one: t.admin.shopWantsToJoin, many: t.admin.shopsWantToJoin, href: "/admin/universities" },
    { count: waiting.events, one: t.admin.productSentToEvent, many: t.admin.productsSentToEvents, href: "/admin/events" },
  ].filter((task) => task.count > 0);

  const numbers = [
    { label: t.admin.people, value: totals.people },
    { label: t.admin.shops, value: totals.shops },
    { label: t.admin.ordersDelivered, value: totals.delivered },
    { label: t.admin.sales, value: taka(totals.sales) },
    { label: t.admin.feesOwedToNashwa, value: taka(totals.owed) },
  ];

  return (
    <>
      <TabHeader title={t.admin.overview} />

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-4 py-3 text-base font-bold">{t.admin.waitingForYou}</h2>
        {tasks.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted">{t.admin.nothingIsWaitingYou}</p>
        ) : (
          <ul className="divide-y divide-line">
            {tasks.map((task) => (
              <li key={task.href}>
                <Link href={task.href} className="flex items-center gap-4 px-4 py-3.5 text-sm hover:bg-brand/5 transition-colors">
                  <span className="min-w-8 text-2xl font-bold leading-none text-brand">{task.count}</span>
                  <span className="flex-1 font-semibold">{task.count === 1 ? task.one : task.many}</span>
                  <ChevronRight size={18} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-4 md:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-base font-bold">{t.admin.nashwaSoFar}</h2>
          <Link href="/admin/sales" className="inline-flex items-center gap-1 text-sm text-brand hover:underline">
            {t.adminSales.seeAll} <ChevronRight size={16} />
          </Link>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
          {numbers.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-2xl font-bold leading-tight">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <AdminLogoutEverywhere />
    </>
  );
}
