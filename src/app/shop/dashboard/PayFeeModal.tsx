"use client";


import { taka } from "@/lib/taka";
import { useState } from "react";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";

interface PayFeeModalProps {
  shopUid: string;
  debt: number;
  paymentInfo: string | null;
  onClose: () => void;
}

export default function PayFeeModal({ shopUid, debt, paymentInfo, onClose }: PayFeeModalProps) {
  const t = useT();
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
        addToast(data.error || t.dash.couldnTSendPayment, "error");
      }
    } catch {
      addToast(t.dash.networkErrorPleaseTry2, "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      title={t.dash.payNashwaFee}
      text={t.dash.youOweX(taka(debt))}
      size="sm"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.dash.cancel}</button>
          <button type="submit" form="fee-form" disabled={sending || !paymentInfo} className={btnPrimary}>{sending ? t.dash.sending : t.dash.sendForChecking}</button>
        </>
      }
    >
      <form id="fee-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <p className="rounded-lg bg-page px-3 py-2.5 text-sm whitespace-pre-line">
          {paymentInfo ? t.dash.sendMoneyTo(paymentInfo) : t.dash.paymentDetailsAreNot}
        </p>
        <Field label={t.dash.amountYouPaid}>
          <input type="number" min="1" max={debt} step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className={FIELD} />
        </Field>
        <Field label={t.dash.paidWith}>
          <select value={method} onChange={(e) => setMethod(e.target.value)} className={FIELD}>
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
            <option value="bank">{t.dash.bankTransfer}</option>
          </select>
        </Field>
        <Field label={t.dash.transactionId}>
          <input minLength={4} maxLength={100} required value={reference} onChange={(e) => setReference(e.target.value)} className={FIELD} />
        </Field>
      </form>
    </Modal>
  );
}
