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
import { useLang, useT } from "@/i18n/client";
import InstitutionPicker from "@/components/institutions/InstitutionPicker";
import type { Institution } from "@/lib/institutionTypes";
import { EVENT_KINDS, type EventKind } from "@/lib/events";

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
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const waiting = products.filter((product) => product.status === "pending");
  const [tab, setTab] = useState<"events" | "products">(waiting.length > 0 ? "products" : "events");
  const [isPending, startTransition] = useTransition();
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [kind, setKind] = useState<EventKind>("carnival");
  const [institution, setInstitution] = useState<Institution | null>(null);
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
        addToast(res.ok ? done : data.message || t.admin.somethingWentWrongTry, res.ok ? "success" : "error");
        if (!res.ok) return;
        after?.();
        router.refresh();
      } catch {
        addToast(t.admin.noConnectionTryAgain, "error");
      }
    });
  };

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) return addToast(t.admin.addCoverPhoto, "error");
    if (new Date(form.endsAt) <= new Date(form.startAt)) return addToast(t.admin.eventMustEndAfter, "error");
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
        kind,
        university_uid: institution?.university_uid ?? null,
      },
      t.admin.eventAdded,
      () => {
        setIsAdding(false);
        setForm(EMPTY);
        setImageUrl(null);
        setInstitution(null);
      },
    );
  };

  return (
    <>
      <TabHeader title={t.admin.events} text={t.admin.addEventsAndCheck}>
        <button type="button" onClick={() => setIsAdding(true)} className={btnPrimary}><PlusCircle size={18} /> {t.admin.addEvent}</button>
      </TabHeader>
      <AdminTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "events", label: t.admin.events, count: events.length },
          { id: "products", label: t.admin.productsToCheck, count: waiting.length },
        ]}
      />

      {tab === "events" &&
        (events.length === 0 ? (
          <EmptyState title={t.admin.noEventsYet} text={t.admin.addFirstOneOr} />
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
                      <p className="text-muted">{t.admin.byWhere(event.shop_name ?? event.host_name ?? "Nashwa", event.venue)}</p>
                    </div>
                    <p>{t.admin.fromTo(adminTime(event.start_at, lang), adminTime(event.ends_at, lang))}</p>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                      <span className="font-semibold">{!event.is_active ? t.admin.hidden : isOver ? t.admin.finished : t.admin.showing}</span>
                      {!isOver && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => send("/admin/api/events", "PATCH", { event_uid: event.event_uid, is_active: !event.is_active }, event.is_active ? t.admin.eventHidden : t.admin.eventIsShowingAgain)}
                          className={event.is_active ? btnDanger : btnPlain}
                        >
                          {event.is_active ? t.admin.hideEvent : t.admin.showEvent}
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
          <EmptyState title={t.admin.noProductsYet} text={t.admin.whenShopSendsProduct} />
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
                    <p className="text-xs text-muted">{t.admin.forEvent(product.event_title)}</p>
                  </div>
                  {product.status === "pending" ? (
                    <div className="flex w-full justify-end gap-2 sm:w-auto">
                      <button type="button" disabled={isPending} onClick={() => send("/admin/api/event-products", "POST", { ...body, action: "reject" }, t.admin.productRejected)} className={btnDanger}>{t.admin.reject}</button>
                      <button type="button" disabled={isPending} onClick={() => send("/admin/api/event-products", "POST", { ...body, action: "approve" }, t.admin.productApproved)} className={btnPrimary}>{t.admin.approve}</button>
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
          title={t.admin.addEvent2}
          onClose={() => setIsAdding(false)}
          footer={
            <>
              <button type="button" onClick={() => setIsAdding(false)} className={btnPlain}>{t.admin.cancel}</button>
              <button type="submit" form="admin-event-form" disabled={isPending} className={btnPrimary}>{isPending ? t.admin.adding : t.admin.addEvent}</button>
            </>
          }
        >
          <form id="admin-event-form" onSubmit={addEvent} className="flex flex-col gap-4">
            <ImageUpload label={t.admin.coverPhoto} folder="events" aspect={2.5} value={imageUrl} onUploaded={setImageUrl} />
            <Field label={t.admin.eventName}><input required maxLength={200} value={form.title} onChange={(e) => set({ title: e.target.value })} className={FIELD} /></Field>
            <Field label={t.events.kindLabel}>
              <select value={kind} onChange={(e) => setKind(e.target.value as EventKind)} className={FIELD}>
                {EVENT_KINDS.map((k) => <option key={k} value={k}>{t.events.kinds[k]}</option>)}
              </select>
            </Field>
            <div className="flex flex-col gap-1 text-sm">
              <span className="font-semibold">{t.events.institutionOptional}</span>
              <InstitutionPicker label={t.events.institutionOptional} value={institution} onChange={setInstitution} />
              <span className="text-xs text-muted">{t.events.institutionOptionalHint}</span>
            </div>
            <Field label={t.admin.place}><input required maxLength={200} value={form.venue} onChange={(e) => set({ venue: e.target.value })} className={FIELD} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t.admin.starts}><input required type="datetime-local" value={form.startAt} onChange={(e) => set({ startAt: e.target.value })} className={FIELD} /></Field>
              <Field label={t.admin.ends}><input required type="datetime-local" min={form.startAt || undefined} value={form.endsAt} onChange={(e) => set({ endsAt: e.target.value })} className={FIELD} /></Field>
            </div>
            <Field label={t.admin.description}><textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} className={`${FIELD} resize-none`} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
