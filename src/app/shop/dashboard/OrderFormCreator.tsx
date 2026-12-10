"use client";

import { useState } from "react";
import { X } from "@mynaui/icons-react";
import { useToastStore } from "@/zustand/toastStore";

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
          messageText: "Order Form",
          messageType: "order_form",
          isShopMode: true,
          formData: { product_uid: productUid, quantity: Number(quantity), unit_price: Number(price) },
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast("Order form sent", "success");
        onSent();
        onClose();
      } else {
        addToast(data.error || "Couldn't send the order form", "error");
      }
    } catch {
      addToast("Network error. Please try again.", "error");
    } finally {
      setSending(false);
    }
  };

  const total = Number(quantity) * Number(price);
  const inputClass =
    "w-full border border-[#eadfdb] rounded-xl px-3 py-2 text-xs font-normal outline-none focus:border-[#BA5B55] bg-white text-[#1a1a1a]";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 bg-white shadow-2xl rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md p-5 sm:p-6 flex flex-col gap-4 text-xs text-[#1a1a1a]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-bold">Send an order form</h3>
            <p className="text-[#787878] mt-1">{customerName} fills in the address and confirms the order.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-[#787878] cursor-pointer">
            <X size={20} />
          </button>
        </div>

        <label className="flex flex-col gap-1 font-semibold">
          Product
          <select
            required
            value={productUid}
            onChange={(e) => {
              setProductUid(e.target.value);
              const product = products.find((p) => p.product_uid === e.target.value);
              if (product) setPrice(String(Number(product.price)));
            }}
            className={inputClass}
          >
            <option value="" disabled>Choose a product</option>
            {products.map((product) => (
              <option key={product.product_uid} value={product.product_uid}>
                {product.title} (৳{Number(product.price).toFixed(0)})
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 font-semibold">
            Quantity
            <input type="number" required min="1" max="1000" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 font-semibold">
            Price each (৳)
            <input type="number" required min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
          </label>
        </div>

        <div className="flex items-center justify-between border-t border-[#f0f0f0] pt-4">
          <p>
            Total <span className="font-bold text-sm text-[#BA5B55]">৳{Number.isFinite(total) ? total.toFixed(0) : 0}</span>
            <span className="block text-[11px] text-[#787878]">Delivery is added by address</span>
          </p>
          <button type="submit" disabled={sending || !productUid} className="px-5 py-2.5 bg-[#BA5B55] text-white rounded-xl font-bold disabled:opacity-50 cursor-pointer">
            {sending ? "Sending..." : "Send form"}
          </button>
        </div>
      </form>
    </div>
  );
}
