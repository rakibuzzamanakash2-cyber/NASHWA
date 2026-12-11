"use client";

import { Archive, ChartColumn, Check, ChevronRight, PlusCircle, UsersGroup } from "@mynaui/icons-react";
import { orderDate } from "@/components/OrderCard";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { percentText } from "@/lib/commission";
import { DashboardTab, TabHeader } from "./DashboardMenu";
import type { OrderAction, ShopOrder } from "./OrdersTab";
import { useLang, useT } from "@/i18n/client";

interface OverviewTabProps {
  shopName: string;
  orders: ShopOrder[];
  revenue: number;
  debt: number;
  feeRate: number;
  onFeeDetails: () => void;
  unreadMessages: number;
  stock: { soldOut: number; few: number; hidden: number };
  setup: { label: string; done: boolean; tab: DashboardTab }[];
  onOpen: (tab: DashboardTab) => void;
  onAddProduct: () => void;
  onPayFee: () => void;
  onUpdateOrder: (orderUid: string, status: OrderAction) => void;
}

export default function OverviewTab({ shopName, orders, revenue, debt, feeRate, onFeeDetails, unreadMessages, stock, setup, onOpen, onAddProduct, onPayFee, onUpdateOrder }: OverviewTabProps) {
  const t = useT();
  const lang = useLang();
  const waiting = orders.filter((order) => order.status === "pending");
  const toDeliver = orders.filter((order) => order.status === "confirmed").length;
  const delivered = orders.filter((order) => order.status === "completed").length;
  const setupLeft = setup.filter((step) => !step.done).length;

  const numbers = [
    { label: t.dash.toDeliver, value: toDeliver },
    { label: t.dash.delivered, value: delivered },
    { label: t.dash.totalSales, value: taka(revenue) },
  ];

  return (
    <>
      <TabHeader title={shopName}>
        <button type="button" onClick={onAddProduct} className={btnPrimary}>
          <PlusCircle size={18} /> {t.dash.addProduct}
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
      <div className="-mt-2 flex flex-wrap gap-x-5 gap-y-1">
        <button type="button" onClick={() => onOpen("sales")} className="inline-flex w-fit items-center gap-1.5 text-sm text-brand hover:underline cursor-pointer">
          <ChartColumn size={16} /> {t.sales.seeReport}
        </button>
        <button type="button" onClick={() => onOpen("customers")} className="inline-flex w-fit items-center gap-1.5 text-sm text-brand hover:underline cursor-pointer">
          <UsersGroup size={16} /> {t.customers.seeAll}
        </button>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_20rem]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="text-base font-bold">{waiting.length > 0 ? t.dash.newOrdersToAnswer(waiting.length) : t.dash.newOrders}</h2>
            <button type="button" onClick={() => onOpen("orders")} className="text-sm text-brand hover:underline cursor-pointer">{t.dash.allOrders}</button>
          </div>
          {waiting.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">{t.dash.youHaveAnsweredEvery}</p>
          ) : (
            <ul className="divide-y divide-line">
              {waiting.slice(0, 5).map((order) => (
                <li key={order.order_uid} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{order.customer_name}, {taka(order.total_amount)}</p>
                    <p className="truncate">{order.items.map((item) => `${item.quantity} × ${item.product_title}`).join(", ")}</p>
                    <p className="text-xs text-muted">{orderDate(order.created_at, lang)}</p>
                  </div>
                  <button type="button" onClick={() => onUpdateOrder(order.order_uid, "confirmed")} className={btnPlain}>{t.dash.confirm}</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-4">
          <section className="card flex flex-col gap-3 p-4">
            <div>
              <h2 className="text-base font-bold">{t.dash.nashwaFee}</h2>
              <p className="text-sm text-muted">{feeRate === 0 ? t.fees.noFeeLine : t.fees.rateLine(percentText(feeRate))}</p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-2xl font-bold leading-none">{taka(debt)}</p>
              {debt > 0 ? <button type="button" onClick={onPayFee} className={btnPrimary}>{t.dash.payFee}</button> : <p className="text-sm text-muted">{t.dash.nothingToPay}</p>}
            </div>
            <button type="button" onClick={onFeeDetails} className="w-fit text-sm text-brand hover:underline cursor-pointer">{t.fees.seeDetails}</button>
          </section>

          {(stock.soldOut > 0 || stock.few > 0 || stock.hidden > 0) && (
            <button type="button" onClick={() => onOpen("posts")} className="card flex items-start justify-between gap-3 p-4 text-left text-sm cursor-pointer hover:border-brand">
              <span className="flex items-start gap-2.5">
                <Archive size={20} className="mt-0.5 shrink-0 text-brand" />
                <span>
                  <span className="block font-semibold">{t.controls.checkStock}</span>
                  {stock.soldOut > 0 && <span className="block text-red-700">{t.controls.soldOutCount(stock.soldOut)}</span>}
                  {stock.few > 0 && <span className="block text-amber-800">{t.controls.fewCount(stock.few)}</span>}
                  {stock.hidden > 0 && <span className="block text-muted">{t.controls.hiddenCount(stock.hidden)}</span>}
                </span>
              </span>
              <ChevronRight size={18} className="mt-0.5 text-brand" />
            </button>
          )}

          {unreadMessages > 0 && (
            <button type="button" onClick={() => onOpen("messages")} className="card flex items-center justify-between gap-3 p-4 text-left text-sm font-semibold cursor-pointer hover:border-brand">
              {t.dash.unreadMessages(unreadMessages)}
              <ChevronRight size={18} className="text-brand" />
            </button>
          )}

          {setupLeft > 0 && (
            <section className="card p-4">
              <h2 className="text-base font-bold">{t.dash.finishYourShop}</h2>
              <p className="text-sm text-muted">{t.dash.peopleTrustShopThat}</p>
              <ul className="mt-2 flex flex-col text-sm">
                {setup.map((step) => (
                  <li key={step.label}>
                    <button type="button" disabled={step.done} onClick={() => onOpen(step.tab)} className="flex w-full items-center gap-2.5 py-1.5 text-left enabled:cursor-pointer enabled:hover:text-brand">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${step.done ? "border-brand bg-brand text-white" : "border-[#a09b97]"}`}>
                        {step.done && <Check size={13} stroke={3} aria-label={t.dash.done} />}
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
