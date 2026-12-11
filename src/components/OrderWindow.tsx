"use client";

import Photo from "@/components/Photo";
import { Minus, Package, Plus } from "@mynaui/icons-react";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { MAX_QUANTITY } from "@/lib/orderRules";
import { btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { useT } from "@/i18n/client";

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
  // Left out when the shop already set the quantity
  onQuantity?: (quantity: number) => void;
  delivery: DeliveryType;
  onDelivery: (type: DeliveryType) => void;
  charges: Record<DeliveryType, number>;
  details: BuyerDetails;
  onDetails: (change: Partial<BuyerDetails>) => void;
  sending: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export default function OrderWindow(props: OrderWindowProps) {
  const { title, shopName, image, options, unitPrice, quantity, onQuantity, delivery, charges, details, onDetails, sending, onClose } = props;
  const t = useT();
  const subtotal = unitPrice * quantity;
  const price = (amount: number) => (amount === 0 ? t.product.free : taka(amount));

  return (
    <Modal
      title={t.order.title(shopName)}
      onClose={onClose}
      footer={
        <div className="flex w-full flex-col gap-3 pb-1 text-sm">
          <dl className="grid grid-cols-[1fr_auto] gap-y-0.5">
            <dt className="text-muted">{quantity} × {taka(unitPrice)}</dt>
            <dd className="text-right">{taka(subtotal)}</dd>
            <dt className="text-muted">{t.order.delivery}</dt>
            <dd className="text-right">{price(charges[delivery])}</dd>
            <dt className="text-base font-bold">{t.order.total}</dt>
            <dd className="text-right text-base font-bold">{taka(subtotal + charges[delivery])}</dd>
          </dl>
          <button type="submit" form="order-form" disabled={sending} className={`${btnPrimary} w-full py-3.5 text-base`}>
            {sending ? t.order.placing : t.order.place}
          </button>
          <p className="text-center text-xs text-muted">{t.order.payNote}</p>
        </div>
      }
    >
        <form id="order-form" onSubmit={props.onSubmit} className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
              <Photo src={image} alt="" fill sizes="64px" className="object-cover" fallback={<Package size={24} stroke={1.5} />} />
            </span>
            <div className="min-w-0 flex-1 text-sm">
              <p className="line-clamp-2 font-semibold leading-snug">{title}</p>
              {options && <p className="text-xs text-muted">{options}</p>}
              <p className="font-bold">{taka(unitPrice)}</p>
            </div>
            {onQuantity ? (
            <div className="flex shrink-0 items-center rounded-lg border border-line">
              <button type="button" aria-label={t.order.oneLess} disabled={quantity <= 1} onClick={() => onQuantity(quantity - 1)} className="p-2.5 enabled:cursor-pointer enabled:hover:text-brand disabled:opacity-35"><Minus size={16} /></button>
              <span className="min-w-7 text-center text-sm font-bold" aria-live="polite">{quantity}</span>
              <button type="button" aria-label={t.order.oneMore} disabled={quantity >= MAX_QUANTITY} onClick={() => onQuantity(quantity + 1)} className="p-2.5 enabled:cursor-pointer enabled:hover:text-brand disabled:opacity-35"><Plus size={16} /></button>
            </div>
            ) : (
              <span className="shrink-0 text-sm font-semibold">× {quantity}</span>
            )}
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-base font-bold">{t.order.how}</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {([["on_campus", t.order.onCampus], ["standard", t.order.home]] as const).map(([type, label]) => (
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
              <Field label={t.order.name}>
                <input required autoComplete="name" value={details.name} onChange={(e) => onDetails({ name: e.target.value })} className={FIELD} />
              </Field>
              <Field label={t.order.phone}>
                <input required type="tel" autoComplete="tel" value={details.phone} onChange={(e) => onDetails({ phone: e.target.value })} className={FIELD} />
              </Field>
            </div>
            <Field label={t.order.email}>
              <input required type="email" autoComplete="email" value={details.email} onChange={(e) => onDetails({ email: e.target.value })} className={FIELD} />
            </Field>
            <Field label={delivery === "on_campus" ? t.order.whereCampus : t.order.address}>
              <textarea
                required
                rows={2}
                value={details.address}
                onChange={(e) => onDetails({ address: e.target.value })}
                placeholder={delivery === "on_campus" ? t.order.campusPlaceholder : t.order.addressPlaceholder}
                className={`${FIELD} resize-none`}
              />
            </Field>
            <Field label={t.order.note}>
              <input value={details.note} onChange={(e) => onDetails({ note: e.target.value })} placeholder={t.order.notePlaceholder} className={FIELD} />
            </Field>
          </div>
        </form>
    </Modal>
  );
}
