"use client";

import { useState } from "react";
import Link from "next/link";
import OrderWindow, { BuyerDetails, DeliveryType } from "@/components/OrderWindow";
import { OrderProgress } from "@/components/OrderCard";
import { btnDanger, btnPrimary } from "@/lib/buttons";
import { getDeliveryCharge } from "@/lib/orderRules";
import { taka } from "@/lib/taka";
import { useToastStore } from "@/zustand/toastStore";
import type { OrderFormData } from "./types";

interface OrderFormCardProps {
  messageUid: string;
  shopUid: string;
  form: OrderFormData;
  asShop: boolean;
  shopName?: string;
}

const JSON_HEADERS = { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" };

// An order form inside a chat. The shop sends it, the customer fills it in,
// then the same card shows how the order is going.
export default function OrderFormCard({ messageUid, shopUid, form, asShop, shopName }: OrderFormCardProps) {
  const addToast = useToastStore((s) => s.addToast);
  const [isOpen, setIsOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [delivery, setDelivery] = useState<DeliveryType>("on_campus");
  const [details, setDetails] = useState<BuyerDetails>({ name: "", phone: "", email: "", address: "", note: "" });

  const isWaiting = form.status === "pending";
  const subtotal = form.unit_price * form.quantity;
  const address = [form.delivery_address, form.city, form.postal_code].filter(Boolean).join(", ");

  const openForm = async () => {
    setIsOpen(true);
    try {
      const data = await (await fetch("/api/user/update-info")).json();
      const user = data.user;
      if (!user) return;
      setDetails((prev) => ({
        ...prev,
        name: prev.name || user.username || "",
        phone: prev.phone || user.phone || "",
        email: prev.email || user.email || "",
        address: prev.address || user.address || "",
      }));
    } catch {
      // The customer can still type everything
    }
  };

  const request = async (url: string, method: string, body: object, done: string) => {
    setSending(true);
    try {
      const res = await fetch(url, { method, headers: JSON_HEADERS, body: JSON.stringify(body) });
      const data = await res.json();
      addToast(res.ok && data.success ? done : data.error || "Something went wrong. Try again.", res.ok && data.success ? "success" : "error");
      return res.ok;
    } catch {
      addToast("No connection. Try again.", "error");
      return false;
    } finally {
      setSending(false);
    }
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await request(
      "/api/orders",
      "POST",
      {
        shopUid,
        messageUid,
        customerName: details.name,
        customerPhone: details.phone,
        customerEmail: details.email,
        deliveryAddress: details.address,
        note: details.note || null,
        deliveryType: delivery,
      },
      "Order placed. The shop will confirm it soon.",
    );
    if (ok) setIsOpen(false);
  };

  const changeStatus = (status: "confirmed" | "completed" | "cancelled") => {
    const question = {
      confirmed: "Confirm this order? The customer will be told.",
      completed: "Mark this order as delivered? You can't change it after this.",
      cancelled: "Cancel this order? You can't undo it.",
    }[status];
    if (!confirm(question)) return;
    request(`/api/orders/${form.order_uid}`, "PATCH", { status, messageUid }, status === "completed" ? "Order marked as delivered" : `Order ${status}`);
  };

  const canChange = form.status === "submitted" || form.status === "confirmed";

  return (
    <div className="card w-80 max-w-full overflow-hidden text-sm">
      <div className="border-b border-line px-4 py-3">
        {isWaiting ? (
          <p className="font-semibold text-amber-800">{asShop ? "Waiting for the customer" : "The shop made this order for you"}</p>
        ) : (
          <OrderProgress status={form.status === "submitted" ? "pending" : form.status} compact />
        )}
      </div>

      <div className="flex flex-col gap-2.5 px-4 py-3">
        <div className="flex justify-between gap-3">
          <p className="min-w-0">
            <Link href={`/product/${form.product_uid}`} className="font-semibold hover:text-brand">{form.product_title}</Link>
            <span className="block text-xs text-muted">{form.quantity} × {taka(form.unit_price)}</span>
          </p>
          <span className="font-bold">{taka(subtotal)}</span>
        </div>
        {!isWaiting && (
          <>
            <div className="flex justify-between gap-3 border-t border-line pt-2.5">
              <span>Total with delivery</span>
              <span className="font-bold">{taka(form.total_amount)}</span>
            </div>
            <p className="wrap-anywhere">
              <span className="font-semibold">{form.customer_name}</span>, {form.customer_phone}
              <span className="block text-muted">{address}</span>
            </p>
          </>
        )}

        {isWaiting && asShop && <p className="text-xs text-muted">They add their address, then you confirm the order.</p>}
        {isWaiting && !asShop && <button type="button" onClick={openForm} className={btnPrimary}>Add address and order</button>}

        {asShop && canChange && (
          <div className="flex gap-2">
            <button type="button" disabled={sending} onClick={() => changeStatus("cancelled")} className={`${btnDanger} !px-3`}>Cancel</button>
            <button type="button" disabled={sending} onClick={() => changeStatus(form.status === "submitted" ? "confirmed" : "completed")} className={`${btnPrimary} flex-1 !px-3`}>
              {form.status === "submitted" ? "Confirm order" : "Mark as delivered"}
            </button>
          </div>
        )}
        {!asShop && form.status === "completed" && (
          <Link href="/profile?tab=orders" className="font-semibold text-brand hover:underline">Write a review</Link>
        )}
      </div>

      {isOpen && (
        <OrderWindow
          title={form.product_title}
          shopName={shopName || "this shop"}
          options=""
          unitPrice={form.unit_price}
          quantity={form.quantity}
          delivery={delivery}
          onDelivery={setDelivery}
          charges={{ on_campus: getDeliveryCharge(form, "on_campus"), standard: getDeliveryCharge(form, "standard") }}
          details={details}
          onDetails={(change) => setDetails((prev) => ({ ...prev, ...change }))}
          sending={sending}
          onSubmit={placeOrder}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
