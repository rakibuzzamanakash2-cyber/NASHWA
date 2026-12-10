"use client";

import { useState } from "react";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { FIELD } from "@/components/Field";
import { EmptyState } from "@/components/PageShell";
import AdminTabs from "../../component/AdminTabs";
import ShopRequestCard, { type ShopRequest } from "../../component/ShopRequestCard";

interface AdminShopsClientProps {
  pendingRequests: ShopRequest[];
  approvedShops: ShopRequest[];
}

export default function AdminShopsClient({ pendingRequests, approvedShops }: AdminShopsClientProps) {
  const [tab, setTab] = useState<"waiting" | "approved">("waiting");
  const [search, setSearch] = useState("");
  const word = search.trim().toLowerCase();
  const matching = approvedShops.filter((shop) => `${shop.shop_name} ${shop.username} ${shop.shop_phone}`.toLowerCase().includes(word));
  const shown = tab === "waiting" ? pendingRequests : matching;

  return (
    <>
      <TabHeader title="Shops" text="Check the National ID before you approve a shop." />
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "waiting", label: "Waiting", count: pendingRequests.length },
          { id: "approved", label: "Approved", count: approvedShops.length },
        ]}
      />
      {tab === "approved" && approvedShops.length > 5 && (
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Shop, owner or phone" aria-label="Find a shop" className={`${FIELD} md:max-w-sm`} />
      )}
      {shown.length === 0 && (
        <EmptyState
          title={tab === "waiting" ? "No shops are waiting" : word ? "No shop matches" : "No approved shops yet"}
          text={tab === "waiting" ? "New requests show here." : undefined}
        />
      )}
      {shown.map((shop) => <ShopRequestCard key={shop.shop_uid} request={shop} isApproved={tab === "approved"} />)}
    </>
  );
}
