"use client";

import { useState } from "react";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { FIELD } from "@/components/Field";
import { EmptyState } from "@/components/PageShell";
import AdminTabs from "../../component/AdminTabs";
import ShopRequestCard, { type ShopRequest } from "../../component/ShopRequestCard";
import { useT } from "@/i18n/client";

interface AdminShopsClientProps {
  pendingRequests: ShopRequest[];
  approvedShops: ShopRequest[];
}

export default function AdminShopsClient({ pendingRequests, approvedShops }: AdminShopsClientProps) {
  const t = useT();
  const [tab, setTab] = useState<"waiting" | "approved">("waiting");
  const [search, setSearch] = useState("");
  const word = search.trim().toLowerCase();
  const matching = approvedShops.filter((shop) => `${shop.shop_name} ${shop.username} ${shop.shop_phone}`.toLowerCase().includes(word));
  const shown = tab === "waiting" ? pendingRequests : matching;

  return (
    <>
      <TabHeader title={t.admin.shops} text={t.admin.checkNationalIdBefore} />
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "waiting", label: t.admin.waiting, count: pendingRequests.length },
          { id: "approved", label: t.admin.approved, count: approvedShops.length },
        ]}
      />
      {tab === "approved" && approvedShops.length > 5 && (
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.admin.shopOwnerOrPhone} aria-label={t.admin.findShop} className={`${FIELD} md:max-w-sm`} />
      )}
      {shown.length === 0 && (
        <EmptyState
          title={tab === "waiting" ? t.admin.noShopsAreWaiting : word ? t.admin.noShopMatches : t.admin.noApprovedShopsYet}
          text={tab === "waiting" ? t.admin.newRequestsShowHere : undefined}
        />
      )}
      {shown.map((shop) => <ShopRequestCard key={shop.shop_uid} request={shop} isApproved={tab === "approved"} />)}
    </>
  );
}
