"use client";


import { taka } from "@/lib/taka";
import { useState } from "react";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { btnPrimary } from "@/lib/buttons";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";

interface OrderFormCreatorProps {
  shopUid: string;
  customerUid: string;
  customerName: string;
  products: { product_uid: string; title: string; price: string }[];
  onClose: () => void;
  onSent: () => void;
}

export default function OrderFormCreator({
  shopUid,
  customerUid,
  customerName,
  products,
  onClose,
  onSent,
}: OrderFormCreatorProps) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const [productUid, setProductUid] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({
          shopUid,
          receiverUid: customerUid,
          messageText: t.dash.orderForm2,
          messageType: "order_form",
          isShopMode: true,
          formData: { product_uid: productUid, quantity: Number(quantity), unit_price: Number(price) },
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast(t.dash.orderFormSent, "success");
        onSent();
        onClose();
      } else {
        addToast(data.error || t.dash.couldnTSendOrder, "error");
      }
    } catch {
      addToast(t.dash.networkErrorPleaseTry2, "error");
    } finally {
      setSending(false);
    }
  };

  const total = Number(quantity) * Number(price);

  return (
    <Modal
      title={t.dash.sendOrderForm}
      text={t.dash.xAddsAddressAnd(customerName)}
      size="sm"
      onClose={onClose}
      footer={
        <>
          <p className="mr-auto text-sm">
            <span className="block text-lg font-bold leading-tight">{taka(total)}</span>
            <span className="text-xs text-muted">{t.dash.deliveryIsAddedLater}</span>
          </p>
          <button type="submit" form="order-form-creator" disabled={sending || !productUid} className={btnPrimary}>{sending ? t.dash.sending : t.dash.sendForm}</button>
        </>
      }
    >
      <form id="order-form-creator" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label={t.dash.product}>
          <select
            required
            value={productUid}
            onChange={(e) => {
              setProductUid(e.target.value);
              const product = products.find((item) => item.product_uid === e.target.value);
              if (product) setPrice(String(Number(product.price)));
            }}
            className={FIELD}
          >
            <option value="" disabled>{t.dash.chooseProduct}</option>
            {products.map((product) => (
              <option key={product.product_uid} value={product.product_uid}>{product.title} ({taka(product.price)})</option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.dash.quantity}>
            <input type="number" required min="1" max="1000" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className={FIELD} />
          </Field>
          <Field label={t.dash.priceEach}>
            <input type="number" required min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={FIELD} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
