"use client";

import { useT } from "@/i18n/client";

export type OrderStatusFilter = "all" | "pending" | "confirmed" | "completed" | "cancelled";

interface OrderFilterProps {
  orders: { status: string }[];
  value: OrderStatusFilter;
  onChange: (value: OrderStatusFilter) => void;
  pendingLabel: string;
  confirmedLabel: string;
}

export default function OrderFilter({ orders, value, onChange, pendingLabel, confirmedLabel }: OrderFilterProps) {
  const t = useT();
  const options: { id: OrderStatusFilter; label: string }[] = [
    { id: "all", label: t.orderFilter.all },
    { id: "pending", label: pendingLabel },
    { id: "confirmed", label: confirmedLabel },
    { id: "completed", label: t.status.delivered },
    { id: "cancelled", label: t.status.cancelled },
  ];

  return (
    <div className="flex gap-2 overflow-x-auto custom-scrollbar">
      {options.map(({ id, label }) => {
        const count = id === "all" ? orders.length : orders.filter((order) => order.status === id).length;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={`shrink-0 !rounded-full border px-3.5 py-2 text-sm leading-none cursor-pointer transition-colors ${
              value === id ? "border-brand bg-brand font-semibold text-white" : "border-line bg-white hover:border-brand hover:text-brand"
            }`}
          >
            {label} <span className={value === id ? "" : "text-muted"}>{count}</span>
          </button>
        );
      })}
    </div>
  );
}
