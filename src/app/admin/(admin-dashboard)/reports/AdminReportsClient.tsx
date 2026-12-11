"use client";

import { useState, useTransition } from "react";
import Photo from "@/components/Photo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package } from "@mynaui/icons-react";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { EmptyState } from "@/components/PageShell";
import { btnDanger, btnPlain } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { useToastStore } from "@/zustand/toastStore";
import AdminTabs, { adminDate } from "../../component/AdminTabs";
import { useLang, useT } from "@/i18n/client";

interface Report {
  report_uid: string;
  reason: string;
  status: string;
  action_taken: string | null;
  created_at: string;
  product_uid: string;
  reporter_name: string;
  product_title: string;
  product_price: string;
  product_status: string;
  shop_name: string;
  product_image: string | null;
}

export default function AdminReportsClient({ reports }: { reports: Report[] }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [tab, setTab] = useState<"waiting" | "answered">("waiting");
  const [isPending, startTransition] = useTransition();

  const answer = (report: Report, action: "remove_post" | "dismiss") => {
    if (action === "remove_post" && !confirm(t.admin.removeXShopIs(report.product_title))) return;
    startTransition(async () => {
      try {
        const res = await fetch("/admin/api/reports", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
          body: JSON.stringify({ report_uid: report.report_uid, action }),
        });
        const data = await res.json();
        addToast(res.ok ? (action === "remove_post" ? t.admin.productRemoved : t.admin.reportClosedProductStays) : data.message || t.admin.somethingWentWrongTry, res.ok ? "success" : "error");
        router.refresh();
      } catch {
        addToast(t.admin.noConnectionTryAgain, "error");
      }
    });
  };

  const waiting = reports.filter((report) => report.status === "pending");
  const shown = tab === "waiting" ? waiting : reports.filter((report) => report.status !== "pending");

  return (
    <>
      <TabHeader title={t.admin.reports} text={t.admin.productsThatPeopleSaid} />
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "waiting", label: t.admin.waiting, count: waiting.length },
          { id: "answered", label: t.admin.answered, count: reports.length - waiting.length },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyState title={tab === "waiting" ? t.admin.noReportsToCheck : t.admin.noAnsweredReportsYet} />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {shown.map((report) => (
            <li key={report.report_uid} className="flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-4 text-sm md:px-5">
              <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
                <Photo src={report.product_image} alt="" fill sizes="64px" className="object-cover" fallback={<Package size={24} stroke={1.5} />} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold leading-tight">
                  {report.product_status === "active" ? (
                    <Link href={`/product/${report.product_uid}`} target="_blank" className="hover:text-brand">{report.product_title}</Link>
                  ) : (
                    report.product_title
                  )}
                </p>
                <p className="text-xs text-muted">{report.shop_name}, {taka(report.product_price)}</p>
                <p className="mt-2 wrap-break-word">“{report.reason}”</p>
                <p className="text-xs text-muted">{report.reporter_name}, {adminDate(report.created_at, lang)}</p>
              </div>
              {report.status === "pending" ? (
                <div className="flex w-full justify-end gap-2 md:w-auto">
                  <button type="button" disabled={isPending} onClick={() => answer(report, "dismiss")} className={btnPlain}>{t.admin.keepProduct}</button>
                  <button type="button" disabled={isPending} onClick={() => answer(report, "remove_post")} className={btnDanger}>{t.admin.removeProduct}</button>
                </div>
              ) : (
                <span className="font-semibold">{report.action_taken === "removed_post" ? t.admin.productRemoved : t.admin.productKept}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
