"use client";

import { useState, useTransition } from "react";
import Photo, { PlainPhoto } from "@/components/Photo";
import EventCoverFallback from "@/components/EventCoverFallback";
import { useRouter } from "next/navigation";
import { Package, PlusCircle } from "@mynaui/icons-react";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import Field, { FIELD } from "@/components/Field";
import ImageUpload from "@/components/ImageUpload";
import Modal from "@/components/Modal";
import { EmptyState } from "@/components/PageShell";
import { btnDanger, btnPlain, btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { useToastStore } from "@/zustand/toastStore";
import AdminTabs, { adminTime, Status } from "../../component/AdminTabs";

interface CampusEvent {
  event_uid: string;
  title: string;
  description: string | null;
  image_url: string | null;
  venue: string;
  host_name: string | null;
  shop_name: string | null;
  start_at: string;
  ends_at: string;
  is_active: boolean;
}

interface EventProduct {
  event_uid: string;
  product_uid: string;
  status: string;
  product_title: string;
  product_price: string;
  shop_name: string;
  event_title: string;
  product_image: string | null;
}

const EMPTY = { title: "", venue: "", startAt: "", endsAt: "", description: "" };

export default function AdminEventsClient({ events, products }: { events: CampusEvent[]; products: EventProduct[] }) {
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const waiting = products.filter((product) => product.status === "pending");
  const [tab, setTab] = useState<"events" | "products">(waiting.length > 0 ? "products" : "events");
  const [isPending, startTransition] = useTransition();
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const set = (change: Partial<typeof EMPTY>) => setForm((prev) => ({ ...prev, ...change }));

  const send = (url: string, method: string, body: object, done: string, after?: () => void) => {
    startTransition(async () => {
      try {
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        addToast(res.ok ? done : data.message || "Something went wrong. Try again.", res.ok ? "success" : "error");
        if (!res.ok) return;
        after?.();
        router.refresh();
      } catch {
        addToast("No connection. Try again.", "error");
      }
    });
  };

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) return addToast("Add a cover photo.", "error");
    if (new Date(form.endsAt) <= new Date(form.startAt)) return addToast("The event must end after it starts.", "error");
    send(
      "/admin/api/events",
      "POST",
      {
        title: form.title,
        description: form.description,
        venue: form.venue,
        image_url: imageUrl,
        start_at: new Date(form.startAt).toISOString(),
        ends_at: new Date(form.endsAt).toISOString(),
      },
      "Event added",
      () => {
        setIsAdding(false);
        setForm(EMPTY);
        setImageUrl(null);
      },
    );
  };

  return (
    <>
      <TabHeader title="Events" text="Add events and check the products shops send to them.">
        <button type="button" onClick={() => setIsAdding(true)} className={btnPrimary}><PlusCircle size={18} /> Add event</button>
      </TabHeader>
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "events", label: "Events", count: events.length },
          { id: "products", label: "Products to check", count: waiting.length },
        ]}
      />

      {tab === "events" &&
        (events.length === 0 ? (
          <EmptyState title="No events yet" text="Add the first one, or wait for a shop to add its own." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => {
              const isOver = new Date(event.ends_at) < new Date();
              return (
                <article key={event.event_uid} className="card flex flex-col overflow-hidden">
                  <div className="cover-plain relative h-32">
                    <PlainPhoto src={event.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<EventCoverFallback />} />
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-4 text-sm">
                    <div>
                      <h3 className="text-base font-bold leading-tight">{event.title}</h3>
                      <p className="text-muted">By {event.shop_name ?? event.host_name ?? "Nashwa"}, {event.venue}</p>
                    </div>
                    <p>{adminTime(event.start_at)} to {adminTime(event.ends_at)}</p>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                      <span className="font-semibold">{!event.is_active ? "Hidden" : isOver ? "Finished" : "Showing"}</span>
                      {!isOver && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => send("/admin/api/events", "PATCH", { event_uid: event.event_uid, is_active: !event.is_active }, event.is_active ? "Event hidden" : "Event is showing again")}
                          className={event.is_active ? btnDanger : btnPlain}
                        >
                          {event.is_active ? "Hide event" : "Show event"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ))}

      {tab === "products" &&
        (products.length === 0 ? (
          <EmptyState title="No products yet" text="When a shop sends a product to an event, you check it here." />
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {products.map((product) => {
              const body = { event_uid: product.event_uid, product_uid: product.product_uid };
              return (
                <li key={`${product.event_uid}-${product.product_uid}`} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 text-sm md:px-5">
                  <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eeecea] text-[#a09b97]">
                    <Photo src={product.product_image} alt="" fill sizes="64px" className="object-cover" fallback={<Package size={24} stroke={1.5} />} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold leading-tight">{product.product_title}, {taka(product.product_price)}</p>
                    <p>{product.shop_name}</p>
                    <p className="text-xs text-muted">For {product.event_title}</p>
                  </div>
                  {product.status === "pending" ? (
                    <div className="flex w-full justify-end gap-2 sm:w-auto">
                      <button type="button" disabled={isPending} onClick={() => send("/admin/api/event-products", "POST", { ...body, action: "reject" }, "Product rejected")} className={btnDanger}>Reject</button>
                      <button type="button" disabled={isPending} onClick={() => send("/admin/api/event-products", "POST", { ...body, action: "approve" }, "Product approved")} className={btnPrimary}>Approve</button>
                    </div>
                  ) : (
                    <Status value={product.status} />
                  )}
                </li>
              );
            })}
          </ul>
        ))}

      {isAdding && (
        <Modal
          title="Add an event"
          onClose={() => setIsAdding(false)}
          footer={
            <>
              <button type="button" onClick={() => setIsAdding(false)} className={btnPlain}>Cancel</button>
              <button type="submit" form="admin-event-form" disabled={isPending} className={btnPrimary}>{isPending ? "Adding..." : "Add event"}</button>
            </>
          }
        >
          <form id="admin-event-form" onSubmit={addEvent} className="flex flex-col gap-4">
            <ImageUpload label="Cover photo" folder="events" aspect={2.5} value={imageUrl} onUploaded={setImageUrl} />
            <Field label="Event name"><input required maxLength={200} value={form.title} onChange={(e) => set({ title: e.target.value })} className={FIELD} /></Field>
            <Field label="Place"><input required maxLength={200} value={form.venue} onChange={(e) => set({ venue: e.target.value })} className={FIELD} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Starts"><input required type="datetime-local" value={form.startAt} onChange={(e) => set({ startAt: e.target.value })} className={FIELD} /></Field>
              <Field label="Ends"><input required type="datetime-local" min={form.startAt || undefined} value={form.endsAt} onChange={(e) => set({ endsAt: e.target.value })} className={FIELD} /></Field>
            </div>
            <Field label="Description"><textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} className={`${FIELD} resize-none`} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
