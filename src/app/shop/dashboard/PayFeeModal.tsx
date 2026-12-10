"use client";


import { taka } from "@/lib/taka";
import { useState } from "react";
import { useToastStore } from "@/zustand/toastStore";

interface PayFeeModalProps {
  shopUid: string;
  debt: number;
  paymentInfo: string | null;
  onClose: () => void;
}

export default function PayFeeModal({ shopUid, debt, paymentInfo, onClose }: PayFeeModalProps) {
  const addToast = useToastStore((s) => s.addToast);
  const [amount, setAmount] = useState(debt.toFixed(2));
  const [method, setMethod] = useState("bkash");
  const [reference, setReference] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/shop/api/pay-debt", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ shopUid, amount: Number(amount), method, reference }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast(data.message, "success");
        onClose();
      } else {
        addToast(data.error || "Couldn't send the payment", "error");
      }
    } catch {
      addToast("Network error. Please try again.", "error");
    } finally {
      setSending(false);
    }
  };

  const inputClass =
    "w-full border border-line rounded-xl px-3 py-2 text-xs outline-none focus:border-brand bg-white text-[#1a1a1a]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 bg-white border border-line shadow-2xl rounded-3xl max-w-sm w-full p-6 flex flex-col gap-4 text-xs text-[#1a1a1a]"
      >
        <div>
          <h3 className="text-base font-bold">Pay platform fee</h3>
          <p className="text-muted mt-1">You owe {taka(debt)}.</p>
        </div>

        <p className="bg-[#fcf8f7] border border-[#f7e6e3] rounded-xl p-3 whitespace-pre-line">
          {paymentInfo
            ? `1. Send the money to:\n${paymentInfo}\n2. Enter the transaction ID below.`
            : "Payment details are not set up yet. Please contact the Nashwa admin."}
        </p>

        <label className="flex flex-col gap-1 font-semibold">
          Amount you paid (৳)
          <input type="number" min="1" max={debt} step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Paid with
          <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass}>
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
            <option value="bank">Bank transfer</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 font-semibold">
          Transaction ID
          <input type="text" minLength={4} maxLength={100} required value={reference} onChange={(e) => setReference(e.target.value)} className={inputClass} />
        </label>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-line rounded-xl font-semibold cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={sending || !paymentInfo} className="px-4 py-2 bg-brand text-white rounded-xl font-bold disabled:opacity-50 cursor-pointer">
            {sending ? "Sending..." : "Send for checking"}
          </button>
        </div>
      </form>
    </div>
  );
}
