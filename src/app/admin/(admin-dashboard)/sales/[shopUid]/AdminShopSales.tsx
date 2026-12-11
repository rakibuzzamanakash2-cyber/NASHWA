"use client";

import Link from "next/link";
import { ChevronLeft } from "@mynaui/icons-react";
import SalesReportView from "@/components/sales/SalesReportView";
import { useT } from "@/i18n/client";

// One shop's report, as its owner sees it, opened by the admin
export default function AdminShopSales({ shopUid, shopName, backLabel }: { shopUid: string; shopName: string; backLabel: string }) {
  const t = useT();
  return (
    <>
      <Link href="/admin/sales" className="-mb-2 inline-flex w-fit items-center gap-1 text-sm text-brand hover:underline">
        <ChevronLeft size={16} /> {backLabel}
      </Link>
      <SalesReportView
        endpoint={(range) => `/admin/api/sales-report?shopUid=${encodeURIComponent(shopUid)}&range=${range}`}
        title={t.adminSales.shopTitle(shopName)}
        intro={t.adminSales.shopIntro}
        fileName={`nashwa-sales-${shopName.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}`}
      />
    </>
  );
}
