"use client";


import { taka } from "@/lib/taka";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToastStore } from "@/zustand/toastStore";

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
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [busyId, setBusyId] = useState<string | null>(null);

  const review = async (payment: PlatformPayment, action: "approve" | "reject") => {
    const question =
      action === "approve"
        ? `Approve ${taka(payment.amount)} from ${payment.shop_name}? Only do this after you have seen the money arrive.`
        : `Reject this payment from ${payment.shop_name}?`;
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
      addToast("Network error. Please try again.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 text-[#e0e0e0]">
      <div className="border-b border-[#2a2a2a] pb-4">
        <h2 className="text-2xl font-bold text-white mb-1">Platform Fee Payments</h2>
        <p className="text-xs text-[#888]">
          Check each transaction ID in your bKash, Nagad or bank account before approving it.
        </p>
      </div>

      {payments.length === 0 ? (
        <p className="border border-dashed border-[#333] rounded-3xl p-12 text-center text-sm text-[#aaa]">
          No payments yet.
        </p>
      ) : (
        payments.map((payment) => (
          <div
            key={payment.payment_uid}
            className="bg-[#181818] border border-[#2a2a2a] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs"
          >
            <div className="flex flex-col gap-1">
              <p className="text-sm font-bold text-white">
                {payment.shop_name} · {taka(payment.amount)}
              </p>
              <p className="text-[#aaa]">
                {payment.method} · Transaction ID: <span className="tabular-nums">{payment.reference}</span>
              </p>
              <p className="text-[#888]">
                {payment.shop_phone} · Still owes {taka(payment.platform_debt)} ·{" "}
                {payment.created_at.slice(0, 10)}
              </p>
            </div>
            {payment.status === "pending" ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => review(payment, "reject")}
                  className="px-4 py-2 border border-[#444] rounded-xl text-[#ccc] hover:border-red-400 disabled:opacity-50 cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => review(payment, "approve")}
                  className="px-4 py-2 bg-brand text-white font-bold rounded-xl hover:bg-brand-dark disabled:opacity-50 cursor-pointer"
                >
                  Approve
                </button>
              </div>
            ) : (
              <span className="capitalize font-bold text-[#888]">{payment.status}</span>
            )}
          </div>
        ))
      )}
    </div>
  );
}
