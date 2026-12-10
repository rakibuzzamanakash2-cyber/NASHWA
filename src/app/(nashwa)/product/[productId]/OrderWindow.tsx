"use client";

import { useEffect } from "react";
import Image from "next/image";
import { Minus, Package, Plus, X } from "@mynaui/icons-react";
import { MAX_QUANTITY } from "@/lib/orderRules";
import { btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";

export type DeliveryType = "standard" | "on_campus";

export interface BuyerDetails {
  name: string;
  phone: string;
  email: string;
  address: string;
  note: string;
}

interface OrderWindowProps {
  title: string;
  shopName: string;
  image?: string;
  options: string;
  unitPrice: number;
  quantity: number;
  onQuantity: (quantity: number) => void;
  delivery: DeliveryType;
  onDelivery: (type: DeliveryType) => void;
  charges: Record<DeliveryType, number>;
  details: BuyerDetails;
  onDetails: (change: Partial<BuyerDetails>) => void;
  sending: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

const FIELD = "w-full border border-line bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-brand";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      {children}
    </label>
  );
}

export default function OrderWindow(props: OrderWindowProps) {
  const { title, shopName, image, options, unitPrice, quantity, delivery, charges, details, onDetails, sending, onClose } = props;
  const subtotal = unitPrice * quantity;
  const price = (amount: number) => (amount === 0 ? "Free" : taka(amount));

  useEffect(() => {
    const closeOnEscape = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4">
      <div className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={`Order from ${shopName}`} className="animate-in relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white md:rounded-3xl">
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 md:px-6">
          <h2 className="text-lg font-bold leading-tight">Order from {shopName}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 p-2 cursor-pointer hover:text-brand"><X size={22} /></button>
        </header>

        <form id="order-form" onSubmit={props.onSubmit} className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-4 md:px-6">
          <div className="flex items-center gap-3">
            <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
              {image ? <Image src={image} alt="" fill sizes="64px" className="object-cover" /> : <Package size={24} stroke={1.5} />}
            </span>
            <div className="min-w-0 flex-1 text-sm">
              <p className="line-clamp-2 font-semibold leading-snug">{title}</p>
              {options && <p className="text-xs text-muted">{options}</p>}
              <p className="font-bold">{taka(unitPrice)}</p>
            </div>
            <div className="flex shrink-0 items-center rounded-lg border border-line">
              <button type="button" aria-label="One less" disabled={quantity <= 1} onClick={() => props.onQuantity(quantity - 1)} className="p-2.5 enabled:cursor-pointer enabled:hover:text-brand disabled:opacity-35"><Minus size={16} /></button>
              <span className="min-w-7 text-center text-sm font-bold" aria-live="polite">{quantity}</span>
              <button type="button" aria-label="One more" disabled={quantity >= MAX_QUANTITY} onClick={() => props.onQuantity(quantity + 1)} className="p-2.5 enabled:cursor-pointer enabled:hover:text-brand disabled:opacity-35"><Plus size={16} /></button>
            </div>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-base font-bold">How do you want to get it?</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {([["on_campus", "On campus"], ["standard", "Home delivery"]] as const).map(([type, label]) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={delivery === type}
                  onClick={() => props.onDelivery(type)}
                  className={`border px-3 py-2.5 text-left text-sm cursor-pointer ${delivery === type ? "border-brand bg-brand/5 text-brand" : "border-line hover:border-brand"}`}
                >
                  <span className="block font-semibold leading-snug">{label}</span>
                  <span className="block leading-snug">{price(charges[type])}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Your name">
                <input required autoComplete="name" value={details.name} onChange={(e) => onDetails({ name: e.target.value })} className={FIELD} />
              </Field>
              <Field label="Phone">
                <input required type="tel" autoComplete="tel" value={details.phone} onChange={(e) => onDetails({ phone: e.target.value })} className={FIELD} />
              </Field>
            </div>
            <Field label="Email">
              <input required type="email" autoComplete="email" value={details.email} onChange={(e) => onDetails({ email: e.target.value })} className={FIELD} />
            </Field>
            <Field label={delivery === "on_campus" ? "Where on campus?" : "Address"}>
              <textarea
                required
                rows={2}
                value={details.address}
                onChange={(e) => onDetails({ address: e.target.value })}
                placeholder={delivery === "on_campus" ? "Building, room or gate" : "House, road, area and city"}
                className={`${FIELD} resize-none`}
              />
            </Field>
            <Field label="Note for the shop (optional)">
              <input value={details.note} onChange={(e) => onDetails({ note: e.target.value })} placeholder="Best time to deliver, or anything else" className={FIELD} />
            </Field>
          </div>
        </form>

        <footer className="flex shrink-0 flex-col gap-3 border-t border-line px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm md:px-6">
          <dl className="grid grid-cols-[1fr_auto] gap-y-0.5">
            <dt className="text-muted">{quantity} × {taka(unitPrice)}</dt>
            <dd className="text-right">{taka(subtotal)}</dd>
            <dt className="text-muted">Delivery</dt>
            <dd className="text-right">{price(charges[delivery])}</dd>
            <dt className="text-base font-bold">Total</dt>
            <dd className="text-right text-base font-bold">{taka(subtotal + charges[delivery])}</dd>
          </dl>
          <button type="submit" form="order-form" disabled={sending} className={`${btnPrimary} w-full py-3.5 text-base`}>
            {sending ? "Placing order..." : "Place order"}
          </button>
          <p className="text-center text-xs text-muted">Pay cash when you get it. The shop confirms your order first.</p>
        </footer>
      </div>
    </div>
  );
}
