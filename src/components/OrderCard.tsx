import Image from "next/image";
import Link from "next/link";
import { Check, Package } from "@mynaui/icons-react";
import { taka } from "@/lib/taka";

export interface OrderItem {
  id: number;
  product_uid: string | null;
  product_title: string;
  variant: string | null;
  unit_price: string;
  quantity: number;
  line_total: string;
  image_url?: string | null;
}

export interface OrderCardOrder {
  order_uid: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  note: string | null;
  delivery_address: string;
  city: string | null;
  postal_code: string | null;
  delivery_type: string;
  payment_method: string;
  subtotal: string;
  delivery_charge: string;
  total_amount: string;
  status: string;
  created_at: string;
  items: OrderItem[];
}

const STEPS = [
  { status: "pending", label: "Placed" },
  { status: "confirmed", label: "Confirmed" },
  { status: "completed", label: "Delivered" },
];

export function orderDate(date: string) {
  return new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dhaka",
  });
}

export function OrderProgress({ status, compact = false }: { status: string; compact?: boolean }) {
  if (status === "cancelled") {
    return <p className="w-fit rounded-full bg-red-50 px-3 py-1.5 text-sm font-semibold leading-none text-red-700">Cancelled</p>;
  }
  const current = STEPS.findIndex((step) => step.status === status);

  return (
    <ol className={`flex items-center text-sm leading-none ${compact ? "gap-1.5" : "gap-2"}`} aria-label={`Order status: ${STEPS[current]?.label ?? status}`}>
      {STEPS.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step.status} className={`flex items-center ${compact ? "gap-1.5" : "gap-2"} ${index > 0 ? `flex-1 ${compact ? "" : "sm:flex-none"}` : ""}`}>
            {index > 0 && <span className={`h-0.5 flex-1 min-w-3 ${compact ? "" : "sm:w-8"} ${done ? "bg-brand" : "bg-line"}`} />}
            <span className={`flex items-center gap-1.5 ${done ? "text-brand" : "text-muted"} ${index === current ? "font-bold" : ""}`}>
              <span className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border ${done ? "border-brand bg-brand text-white" : "border-[#a09b97]"}`}>
                {done && <Check size={12} stroke={3} />}
              </span>
              {/* In a chat there is room for the current step only */}
              {(!compact || index === current) && step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

interface OrderCardProps {
  order: OrderCardOrder;
  title: React.ReactNode;
  contact?: React.ReactNode;
  footer?: React.ReactNode;
  renderItemExtra?: (item: OrderItem) => React.ReactNode;
}

// One order, shown the same way to the customer and to the shop.
export default function OrderCard({ order, title, contact, footer, renderItemExtra }: OrderCardProps) {
  const address = [order.delivery_address, order.city, order.postal_code].filter(Boolean).join(", ");

  return (
    <article className="card overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line px-4 py-3.5 md:px-5">
        <div className="min-w-0">
          <h3 className="text-base font-bold leading-tight">{title}</h3>
          <p className="text-xs text-muted">
            {orderDate(order.created_at)}, order {order.order_uid.slice(0, 8).toUpperCase()}
          </p>
        </div>
        <div className="w-full sm:w-auto">
          <OrderProgress status={order.status} />
        </div>
      </header>

      <div className="grid gap-x-10 gap-y-5 px-4 py-4 md:px-5 lg:grid-cols-[1fr_18rem]">
        <ul className="flex flex-col gap-4">
          {order.items.map((item) => {
            const name = <span className="font-semibold">{item.product_title}</span>;
            return (
              <li key={item.id} className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
                    {item.image_url ? <Image src={item.image_url} alt="" fill sizes="56px" className="object-cover" /> : <Package size={22} stroke={1.5} />}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="line-clamp-2 leading-snug">
                      {item.product_uid ? <Link href={`/product/${item.product_uid}`} className="hover:text-brand">{name}</Link> : name}
                    </p>
                    <p className="text-xs text-muted">
                      {item.quantity} × {taka(item.unit_price)}
                      {item.variant && `, ${item.variant}`}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">{taka(item.line_total)}</span>
                </div>
                {renderItemExtra?.(item)}
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col gap-4 text-sm">
          <dl className="grid grid-cols-[1fr_auto] gap-y-1">
            <dt className="text-muted">Products</dt>
            <dd className="text-right">{taka(order.subtotal)}</dd>
            <dt className="text-muted">{order.delivery_type === "on_campus" ? "Campus delivery" : "Home delivery"}</dt>
            <dd className="text-right">{Number(order.delivery_charge) ? taka(order.delivery_charge) : "Free"}</dd>
            <dt className="border-t border-line pt-1.5 mt-0.5 font-bold">Total</dt>
            <dd className="border-t border-line pt-1.5 mt-0.5 text-right font-bold">{taka(order.total_amount)}</dd>
            <dd className="col-span-2 text-xs text-muted">
              {order.payment_method === "cod" ? "Cash on delivery" : order.payment_method}
            </dd>
          </dl>
          <div>
            <p className="font-semibold">Deliver to {order.customer_name}</p>
            <p className="wrap-break-word">{address}</p>
            {contact ?? <p>{order.customer_phone}</p>}
            {order.note && <p className="mt-2 rounded-lg bg-page px-3 py-2 wrap-break-word">{order.note}</p>}
          </div>
        </div>
      </div>

      {footer && <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 md:px-5">{footer}</footer>}
    </article>
  );
}
