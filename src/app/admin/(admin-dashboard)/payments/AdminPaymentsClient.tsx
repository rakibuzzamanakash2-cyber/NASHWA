"use client";


import { taka } from "@/lib/taka";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import { EmptyState } from "@/components/PageShell";
import { btnDanger, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import AdminTabs, { adminDate, Status } from "../../component/AdminTabs";
import { useLang, useT } from "@/i18n/client";

const METHODS: Record<string, string> = { bkash: "bKash", nagad: "Nagad", bank: "Bank" };

export interface PlatformPayment {
  payment_uid: string;
  amount: string;
  method: string;
  reference: string;
  status: string;
  created_at: string;
  shop_name: string;
  shop_phone: string;
  platform_debt: string;
}

export default function AdminPaymentsClient({ payments }: { payments: PlatformPayment[] }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [tab, setTab] = useState<"waiting" | "answered">("waiting");
  const [busyId, setBusyId] = useState<string | null>(null);

  const review = async (payment: PlatformPayment, action: "approve" | "reject") => {
    const question =
      action === "approve"
        ? t.admin.approvePaymentQ(taka(payment.amount), payment.shop_name)
        : t.admin.rejectPaymentQ(payment.shop_name);
    if (!confirm(question)) return;

    setBusyId(payment.payment_uid);
    try {
      const res = await fetch("/admin/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ payment_uid: payment.payment_uid, action }),
      });
      const data = await res.json();
      addToast(data.message, res.ok ? "success" : "error");
      router.refresh();
    } catch {
      addToast(t.admin.networkErrorPleaseTry, "error");
    } finally {
      setBusyId(null);
    }
  };

  const waiting = payments.filter((payment) => payment.status === "pending");
  const shown = tab === "waiting" ? waiting : payments.filter((payment) => payment.status !== "pending");

  return (
    <>
      <TabHeader title={t.admin.feePayments} text={t.admin.findEachTransactionId} />
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "waiting", label: t.admin.waiting, count: waiting.length },
          { id: "answered", label: t.admin.answered, count: payments.length - waiting.length },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyState title={tab === "waiting" ? t.admin.noPaymentsToCheck : t.admin.noAnsweredPaymentsYet} />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {shown.map((payment) => (
            <li key={payment.payment_uid} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 text-sm md:px-5">
              <div className="min-w-0">
                <p className="text-base font-bold leading-tight">{payment.shop_name}, {taka(payment.amount)}</p>
                <p>{t.admin.methodTransaction(payment.method === "bank" ? t.admin.bank : METHODS[payment.method] ?? payment.method)} <span className="font-semibold wrap-anywhere">{payment.reference}</span></p>
                <p className="text-xs text-muted">{t.admin.paymentMeta(adminDate(payment.created_at, lang), payment.shop_phone, taka(payment.platform_debt))}</p>
              </div>
              {payment.status === "pending" ? (
                <div className="flex gap-2">
                  <button type="button" disabled={busyId !== null} onClick={() => review(payment, "reject")} className={btnDanger}>{t.admin.reject}</button>
                  <button type="button" disabled={busyId !== null} onClick={() => review(payment, "approve")} className={btnPrimary}>{t.admin.approve}</button>
                </div>
              ) : (
                <Status value={payment.status} />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
