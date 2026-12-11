"use client";

import { useState } from "react";
import Link from "next/link";
import Photo from "@/components/Photo";
import { Package } from "@mynaui/icons-react";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { EmptyState } from "@/components/PageShell";
import { btnPlain } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { REVIEW_THRESHOLD_FOR_DISPLAY } from "@/lib/productFilters";
import AdminTabs, { adminDate } from "../../component/AdminTabs";
import ModerationActions from "../../component/ModerationActions";
import { useLang, useServerText, useT } from "@/i18n/client";

export interface ReportedProduct {
  product_uid: string;
  title: string;
  price: string;
  status: string;
  removed_by: string | null;
  removed_reason: string | null;
  shop_name: string;
  shop_uid: string;
  image: string | null;
  open_reports: number;
  last_report: string;
  reports: { report_uid: string; reason: string; status: string; action_taken: string | null; created_at: string; reporter_name: string | null }[];
}

const SHOWN_REASONS = 3;

export default function AdminReportsClient({ products }: { products: ReportedProduct[] }) {
  const t = useT();
  const [tab, setTab] = useState<"waiting" | "answered">("waiting");

  // Waiting: open reports on a product still on Nashwa
  const waiting = products.filter((p) => p.open_reports > 0 && p.status !== "removed");
  const answered = products.filter((p) => !(p.open_reports > 0 && p.status !== "removed"));
  const shown = tab === "waiting" ? waiting : answered;

  return (
    <>
      <TabHeader title={t.moderation.reportsTitle} text={t.moderation.reportsIntro(REVIEW_THRESHOLD_FOR_DISPLAY)}>
        <Link href="/admin/products" className={btnPlain}>{t.moderation.manageAll}</Link>
      </TabHeader>
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "waiting", label: t.admin.waiting, count: waiting.length },
          { id: "answered", label: t.admin.answered, count: answered.length },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyState title={tab === "waiting" ? t.admin.noReportsToCheck : t.admin.noAnsweredReportsYet} />
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((product) => <ReportedCard key={product.product_uid} product={product} />)}
        </ul>
      )}
    </>
  );
}

function ReportedCard({ product }: { product: ReportedProduct }) {
  const t = useT();
  const st = useServerText();
  const lang = useLang();
  const [all, setAll] = useState(false);
  const isWaiting = product.open_reports > 0 && product.status !== "removed";
  const reports = isWaiting ? product.reports.filter((r) => r.status === "pending") : product.reports;
  const visible = all ? reports : reports.slice(0, SHOWN_REASONS);

  return (
    <li className="card flex flex-col gap-3 p-4 text-sm md:px-5">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
          <Photo src={product.image} alt="" fill sizes="64px" className="object-cover" fallback={<Package size={24} stroke={1.5} />} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold leading-tight">
            {product.status === "active" ? (
              <Link href={`/product/${product.product_uid}`} target="_blank" className="hover:text-brand">{product.title}</Link>
            ) : (
              product.title
            )}
          </p>
          <p className="text-xs text-muted">{product.shop_name}, {taka(product.price)}</p>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            {isWaiting && <span className="font-semibold">{t.moderation.openReports(product.open_reports)}</span>}
            {product.status === "under_review" && (
              <span className="rounded bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800">{t.moderation.hiddenBadge}</span>
            )}
            {!isWaiting && (
              <span className={`font-semibold ${product.status === "removed" ? "text-red-700" : ""}`}>
                {product.status === "removed" ? t.moderation.decidedRemoved : t.moderation.decidedKept}
              </span>
            )}
          </p>
          {product.status === "removed" && product.removed_reason && (
            <p className="text-xs text-muted">{t.moderation.reasonLine(st(product.removed_reason))}</p>
          )}
        </div>
        <div className="w-full md:w-auto">
          <ModerationActions
            productUid={product.product_uid}
            title={product.title}
            status={product.status}
            removedBy={product.removed_by}
            openReports={isWaiting ? product.open_reports : 0}
          />
        </div>
      </div>

      <ul className="flex flex-col gap-2 border-t border-line pt-3">
        {visible.map((report) => (
          <li key={report.report_uid}>
            <p className="wrap-break-word">“{report.reason}”</p>
            <p className="text-xs text-muted">{report.reporter_name ?? "—"}, {adminDate(report.created_at, lang)}</p>
          </li>
        ))}
      </ul>
      {reports.length > SHOWN_REASONS && !all && (
        <button type="button" onClick={() => setAll(true)} className="w-fit text-sm text-brand hover:underline cursor-pointer">
          {t.moderation.moreReasons(reports.length - SHOWN_REASONS)}
        </button>
      )}
    </li>
  );
}
