"use client";

import { Check, ChevronRight, PlusCircle } from "@mynaui/icons-react";
import { orderDate } from "@/components/OrderCard";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { DashboardTab, TabHeader } from "./DashboardMenu";
import type { OrderAction, ShopOrder } from "./OrdersTab";

interface OverviewTabProps {
  shopName: string;
  orders: ShopOrder[];
  revenue: number;
  debt: number;
  unreadMessages: number;
  setup: { label: string; done: boolean; tab: DashboardTab }[];
  onOpen: (tab: DashboardTab) => void;
  onAddProduct: () => void;
  onPayFee: () => void;
  onUpdateOrder: (orderUid: string, status: OrderAction) => void;
}

export default function OverviewTab({ shopName, orders, revenue, debt, unreadMessages, setup, onOpen, onAddProduct, onPayFee, onUpdateOrder }: OverviewTabProps) {
  const waiting = orders.filter((order) => order.status === "pending");
  const toDeliver = orders.filter((order) => order.status === "confirmed").length;
  const delivered = orders.filter((order) => order.status === "completed").length;
  const setupLeft = setup.filter((step) => !step.done).length;

  const numbers = [
    { label: "To deliver", value: toDeliver },
    { label: "Delivered", value: delivered },
    { label: "Total sales", value: taka(revenue) },
  ];

  return (
    <>
      <TabHeader title={shopName}>
        <button type="button" onClick={onAddProduct} className={btnPrimary}>
          <PlusCircle size={18} /> Add product
        </button>
      </TabHeader>

      <dl className="card grid grid-cols-3 divide-x divide-line">
        {numbers.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse px-3 py-3.5 md:px-5">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-xl md:text-2xl font-bold leading-tight">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_20rem]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="text-base font-bold">{waiting.length > 0 ? `${waiting.length} new ${waiting.length === 1 ? "order" : "orders"} to answer` : "New orders"}</h2>
            <button type="button" onClick={() => onOpen("orders")} className="text-sm text-brand hover:underline cursor-pointer">All orders</button>
          </div>
          {waiting.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">You have answered every order.</p>
          ) : (
            <ul className="divide-y divide-line">
              {waiting.slice(0, 5).map((order) => (
                <li key={order.order_uid} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{order.customer_name}, {taka(order.total_amount)}</p>
                    <p className="truncate">{order.items.map((item) => `${item.quantity} × ${item.product_title}`).join(", ")}</p>
                    <p className="text-xs text-muted">{orderDate(order.created_at)}</p>
                  </div>
                  <button type="button" onClick={() => onUpdateOrder(order.order_uid, "confirmed")} className={btnPlain}>Confirm</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-4">
          <section className="card flex flex-col gap-3 p-4">
            <div>
              <h2 className="text-base font-bold">Nashwa fee</h2>
              <p className="text-sm text-muted">5% of the products in each delivered order.</p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-2xl font-bold leading-none">{taka(debt)}</p>
              {debt > 0 ? <button type="button" onClick={onPayFee} className={btnPrimary}>Pay fee</button> : <p className="text-sm text-muted">Nothing to pay</p>}
            </div>
          </section>

          {unreadMessages > 0 && (
            <button type="button" onClick={() => onOpen("messages")} className="card flex items-center justify-between gap-3 p-4 text-left text-sm font-semibold cursor-pointer hover:border-brand">
              {unreadMessages} unread {unreadMessages === 1 ? "message" : "messages"}
              <ChevronRight size={18} className="text-brand" />
            </button>
          )}

          {setupLeft > 0 && (
            <section className="card p-4">
              <h2 className="text-base font-bold">Finish your shop</h2>
              <p className="text-sm text-muted">People trust a shop that is filled in.</p>
              <ul className="mt-2 flex flex-col text-sm">
                {setup.map((step) => (
                  <li key={step.label}>
                    <button type="button" disabled={step.done} onClick={() => onOpen(step.tab)} className="flex w-full items-center gap-2.5 py-1.5 text-left enabled:cursor-pointer enabled:hover:text-brand">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${step.done ? "border-brand bg-brand text-white" : "border-[#a09b97]"}`}>
                        {step.done && <Check size={13} stroke={3} aria-label="Done" />}
                      </span>
                      <span className={step.done ? "text-muted line-through" : ""}>{step.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
