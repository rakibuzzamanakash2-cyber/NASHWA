"use client";

import { useState } from "react";
import OrderCard, { OrderCardOrder } from "@/components/OrderCard";
import OrderFilter, { OrderStatusFilter } from "@/components/OrderFilter";
import { EmptyState } from "@/components/PageShell";
import { btnDanger, btnPlain, btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { TabHeader } from "./DashboardMenu";
import { useT } from "@/i18n/client";

export type ShopOrder = OrderCardOrder & { buyer_uid?: string | null };
export type OrderAction = "confirmed" | "completed" | "cancelled";

interface OrdersTabProps {
  orders: ShopOrder[];
  onUpdate: (orderUid: string, status: OrderAction) => void;
  canMessage: (buyerUid: string) => boolean;
  onMessage: (buyerUid: string) => void;
}

export default function OrdersTab({ orders, onUpdate, canMessage, onMessage }: OrdersTabProps) {
  const t = useT();
  const [filter, setFilter] = useState<OrderStatusFilter>("all");
  const [shown, setShown] = useState(15);
  const matching = filter === "all" ? orders : orders.filter((order) => order.status === filter);

  return (
    <>
      <TabHeader title={t.dash.orders} text={t.dash.confirmNewOrdersThen} />

      {orders.length === 0 ? (
        <EmptyState title={t.dash.noOrdersYet} text={t.dash.whenSomeoneBuysFrom} />
      ) : (
        <>
          <OrderFilter
            orders={orders}
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setShown(15);
            }}
            pendingLabel={t.dash.new}
            confirmedLabel={t.dash.toDeliver}
          />
          {matching.length === 0 && <EmptyState title={t.dash.nothingHere} text={t.dash.noOrdersHaveThis} />}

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
                        ? t.dash.noNashwaFeeFor
                        : t.dash.feeLine(taka(Number(order.subtotal) * 0.05), order.status === "completed")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {buyer && canMessage(buyer) && (
                        <button type="button" onClick={() => onMessage(buyer)} className={btnPlain}>{t.dash.message}</button>
                      )}
                      {open && (
                        <button type="button" onClick={() => onUpdate(order.order_uid, "cancelled")} className={btnDanger}>{t.dash.cancelOrder}</button>
                      )}
                      {order.status === "pending" && (
                        <button type="button" onClick={() => onUpdate(order.order_uid, "confirmed")} className={btnPrimary}>{t.dash.confirmOrder}</button>
                      )}
                      {order.status === "confirmed" && (
                        <button type="button" onClick={() => onUpdate(order.order_uid, "completed")} className={btnPrimary}>{t.dash.markAsDelivered}</button>
                      )}
                    </div>
                  </>
                }
              />
            );
          })}

          {matching.length > shown && (
            <button type="button" onClick={() => setShown(shown + 15)} className={btnPlain}>{t.dash.showMoreOrders}</button>
          )}
        </>
      )}
    </>
  );
}
