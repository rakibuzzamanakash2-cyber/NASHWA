"use client";

import { useState } from "react";
import OrderCard, { OrderCardOrder } from "@/components/OrderCard";
import OrderFilter, { OrderStatusFilter } from "@/components/OrderFilter";
import { EmptyState } from "@/components/PageShell";
import { btnDanger, btnPlain, btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { TabHeader } from "./DashboardMenu";

export type ShopOrder = OrderCardOrder & { buyer_uid?: string | null };
export type OrderAction = "confirmed" | "completed" | "cancelled";

interface OrdersTabProps {
  orders: ShopOrder[];
  onUpdate: (orderUid: string, status: OrderAction) => void;
  canMessage: (buyerUid: string) => boolean;
  onMessage: (buyerUid: string) => void;
}

export default function OrdersTab({ orders, onUpdate, canMessage, onMessage }: OrdersTabProps) {
  const [filter, setFilter] = useState<OrderStatusFilter>("all");
  const [shown, setShown] = useState(15);
  const matching = filter === "all" ? orders : orders.filter((order) => order.status === filter);

  return (
    <>
      <TabHeader title="Orders" text="Confirm new orders, then mark them as delivered." />

      {orders.length === 0 ? (
        <EmptyState title="No orders yet" text="When someone buys from your shop, the order shows here." />
      ) : (
        <>
          <OrderFilter
            orders={orders}
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setShown(15);
            }}
            pendingLabel="New"
            confirmedLabel="To deliver"
          />
          {matching.length === 0 && <EmptyState title="Nothing here" text="No orders have this status right now." />}

          {matching.slice(0, shown).map((order) => {
            const open = order.status === "pending" || order.status === "confirmed";
            const buyer = order.buyer_uid;
            return (
              <OrderCard
                key={order.order_uid}
                order={order}
                title={order.customer_name}
                contact={
                  <p className="flex flex-col">
                    <a href={`tel:${order.customer_phone}`} className="w-fit text-brand hover:underline">{order.customer_phone}</a>
                    <a href={`mailto:${order.customer_email}`} className="w-fit max-w-full truncate text-brand hover:underline">{order.customer_email}</a>
                  </p>
                }
                footer={
                  <>
                    <p className="text-xs text-muted">
                      {order.status === "cancelled"
                        ? "No Nashwa fee for a cancelled order"
                        : `Nashwa fee ${taka(Number(order.subtotal) * 0.05)}${order.status === "completed" ? "" : ", added when delivered"}`}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {buyer && canMessage(buyer) && (
                        <button type="button" onClick={() => onMessage(buyer)} className={btnPlain}>Message</button>
                      )}
                      {open && (
                        <button type="button" onClick={() => onUpdate(order.order_uid, "cancelled")} className={btnDanger}>Cancel order</button>
                      )}
                      {order.status === "pending" && (
                        <button type="button" onClick={() => onUpdate(order.order_uid, "confirmed")} className={btnPrimary}>Confirm order</button>
                      )}
                      {order.status === "confirmed" && (
                        <button type="button" onClick={() => onUpdate(order.order_uid, "completed")} className={btnPrimary}>Mark as delivered</button>
                      )}
                    </div>
                  </>
                }
              />
            );
          })}

          {matching.length > shown && (
            <button type="button" onClick={() => setShown(shown + 15)} className={btnPlain}>Show more orders</button>
          )}
        </>
      )}
    </>
  );
}
