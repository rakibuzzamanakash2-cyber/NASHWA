"use client";

import SalesReportView from "@/components/sales/SalesReportView";
import { useT } from "@/i18n/client";

// The seller's own sales report
export default function SalesTab({ shopUid }: { shopUid: string }) {
  const t = useT();
  return (
    <SalesReportView
      endpoint={(range) => `/shop/api/sales-report?shopUid=${encodeURIComponent(shopUid)}&range=${range}`}
      title={t.sales.title}
      intro={t.sales.intro}
    />
  );
}
