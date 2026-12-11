import AdminLogoutEverywhere from "@/app/admin/component/AdminLogoutEverywhere";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "@mynaui/icons-react";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { getWaitingCounts } from "@/app/admin/lib/waitingCounts";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { taka } from "@/lib/taka";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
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
    { count: waiting.shops, one: "shop wants to open", many: "shops want to open", href: "/admin/shops" },
    { count: waiting.payments, one: "fee payment to check", many: "fee payments to check", href: "/admin/payments" },
    { count: waiting.reports, one: "reported product", many: "reported products", href: "/admin/reports" },
    { count: waiting.universities, one: "shop wants to join a university", many: "shops want to join a university", href: "/admin/universities" },
    { count: waiting.events, one: "product sent to an event", many: "products sent to events", href: "/admin/events" },
  ].filter((task) => task.count > 0);

  const numbers = [
    { label: "People", value: totals.people },
    { label: "Shops", value: totals.shops },
    { label: "Orders delivered", value: totals.delivered },
    { label: "Sales", value: taka(totals.sales) },
    { label: "Fees owed to Nashwa", value: taka(totals.owed) },
  ];

  return (
    <>
      <TabHeader title="Overview" />

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-4 py-3 text-base font-bold">Waiting for you</h2>
        {tasks.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted">Nothing is waiting. You have answered everything.</p>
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
        <h2 className="mb-3 text-base font-bold">Nashwa so far</h2>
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
