"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package } from "@mynaui/icons-react";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { EmptyState } from "@/components/PageShell";
import { btnDanger, btnPlain } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { useToastStore } from "@/zustand/toastStore";
import AdminTabs, { adminDate } from "../../component/AdminTabs";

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
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [tab, setTab] = useState<"waiting" | "answered">("waiting");
  const [isPending, startTransition] = useTransition();

  const answer = (report: Report, action: "remove_post" | "dismiss") => {
    if (action === "remove_post" && !confirm(`Remove “${report.product_title}”? The shop is told, and customers can't see it any more.`)) return;
    startTransition(async () => {
      try {
        const res = await fetch("/admin/api/reports", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
          body: JSON.stringify({ report_uid: report.report_uid, action }),
        });
        const data = await res.json();
        addToast(res.ok ? (action === "remove_post" ? "Product removed" : "Report closed, the product stays") : data.message || "Something went wrong. Try again.", res.ok ? "success" : "error");
        router.refresh();
      } catch {
        addToast("No connection. Try again.", "error");
      }
    });
  };

  const waiting = reports.filter((report) => report.status === "pending");
  const shown = tab === "waiting" ? waiting : reports.filter((report) => report.status !== "pending");

  return (
    <>
      <TabHeader title="Reports" text="Products that people said have a problem." />
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "waiting", label: "Waiting", count: waiting.length },
          { id: "answered", label: "Answered", count: reports.length - waiting.length },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyState title={tab === "waiting" ? "No reports to check" : "No answered reports yet"} />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {shown.map((report) => (
            <li key={report.report_uid} className="flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-4 text-sm md:px-5">
              <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
                {report.product_image ? <Image src={report.product_image} alt="" fill sizes="64px" className="object-cover" /> : <Package size={24} stroke={1.5} />}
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
                <p className="text-xs text-muted">{report.reporter_name}, {adminDate(report.created_at)}</p>
              </div>
              {report.status === "pending" ? (
                <div className="flex w-full justify-end gap-2 md:w-auto">
                  <button type="button" disabled={isPending} onClick={() => answer(report, "dismiss")} className={btnPlain}>Keep product</button>
                  <button type="button" disabled={isPending} onClick={() => answer(report, "remove_post")} className={btnDanger}>Remove product</button>
                </div>
              ) : (
                <span className="font-semibold">{report.action_taken === "removed_post" ? "Product removed" : "Product kept"}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
