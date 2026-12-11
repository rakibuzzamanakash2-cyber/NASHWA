"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import { orderDate } from "@/components/OrderCard";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { percentText } from "@/lib/commission";
import { useLang, useT } from "@/i18n/client";

const METHOD: Record<string, string> = { bkash: "bKash", nagad: "Nagad", bank: "Bank" };

interface FeeData {
  rate: number;
  custom: boolean;
  due: number;
  earned: number;
  sales: number;
  paid: number;
  waiting: number;
  orders: { order_uid: string; customer_name: string; subtotal: number; fee_percent: number | null; fee: number; delivered_at: string }[];
  payments: { payment_uid: string; amount: number; method: string; status: string; created_at: string }[];
}

// What the shop owes Nashwa and why: its rate, the fee on each delivered order, and payments
export default function FeeDetailsModal({ onClose, onPay }: { onClose: () => void; onPay: () => void }) {
  const t = useT();
  const lang = useLang();
  const [data, setData] = useState<FeeData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/shop/api/fees")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((d) => live && setData(d))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  return (
    <Modal
      size="lg"
      title={t.fees.title}
      text={data ? (data.rate === 0 ? t.fees.noFeeLine : t.fees.rateLine(percentText(data.rate))) : undefined}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.common.close}</button>
          {data && data.due > 0 && <button type="button" onClick={onPay} className={btnPrimary}>{t.dash.payFee}</button>}
        </>
      }
    >
      {failed && <p className="py-6 text-center text-sm text-muted">{t.common.networkError}</p>}
      {!failed && !data && <p className="py-6 text-center text-sm text-muted">{t.common.loading}</p>}
      {data && (
        <div className="flex flex-col gap-5">
          {data.custom && <p className="rounded-lg bg-brand/5 px-3 py-2 text-sm text-brand">{t.fees.specialRate}</p>}

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
            {[
              { label: t.fees.sales, value: taka(data.sales) },
              { label: t.fees.feeTotal, value: taka(data.earned) },
              { label: t.fees.paid, value: taka(data.paid), tone: "text-emerald-700" },
              { label: t.fees.due, value: taka(data.due), tone: data.due > 0 ? "text-red-700" : "" },
            ].map(({ label, value, tone }) => (
              <div key={label} className="flex flex-col-reverse bg-white px-3 py-3">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className={`text-lg font-bold leading-tight ${tone ?? ""}`}>{value}</dd>
              </div>
            ))}
          </dl>
          {data.waiting > 0 && <p className="-mt-3 text-xs text-amber-800">{t.fees.waiting(taka(data.waiting))}</p>}
          <p className="-mt-2 text-xs text-muted">{t.fees.howItWorks}</p>

          <section>
            <h3 className="text-sm font-bold">{t.fees.perOrder}</h3>
            {data.orders.length === 0 ? (
              <p className="py-4 text-sm text-muted">{t.fees.noOrders}</p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted">
                    <tr>
                      <th className="py-1.5 pr-3 font-normal">{t.fees.delivered}</th>
                      <th className="hidden py-1.5 pr-3 font-normal sm:table-cell">{t.fees.customer}</th>
                      <th className="py-1.5 pr-3 text-right font-normal">{t.fees.products}</th>
                      <th className="py-1.5 pr-3 text-right font-normal">{t.fees.rate}</th>
                      <th className="py-1.5 text-right font-normal">{t.fees.fee}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.orders.map((o) => (
                      <tr key={o.order_uid}>
                        <td className="whitespace-nowrap py-2 pr-3">{orderDate(o.delivered_at, lang)}</td>
                        <td className="hidden max-w-40 truncate py-2 pr-3 sm:table-cell">{o.customer_name}</td>
                        <td className="py-2 pr-3 text-right">{taka(o.subtotal)}</td>
                        <td className="py-2 pr-3 text-right">{o.fee_percent === null ? "-" : percentText(o.fee_percent)}</td>
                        <td className="py-2 text-right font-semibold">{taka(o.fee)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {data.payments.length > 0 && (
            <section>
              <h3 className="text-sm font-bold">{t.fees.payments}</h3>
              <ul className="mt-2 divide-y divide-line text-sm">
                {data.payments.map((p) => (
                  <li key={p.payment_uid} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>{taka(p.amount)} <span className="text-muted">{t.fees.via(METHOD[p.method] ?? p.method)}, {orderDate(p.created_at, lang)}</span></span>
                    <span className={`text-xs font-semibold ${p.status === "approved" ? "text-emerald-700" : p.status === "rejected" ? "text-red-700" : "text-amber-800"}`}>
                      {t.fees.status[p.status as "approved" | "pending" | "rejected"] ?? p.status}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Modal>
  );
}
