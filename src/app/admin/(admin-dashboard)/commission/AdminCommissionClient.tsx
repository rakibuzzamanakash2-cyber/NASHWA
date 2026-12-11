"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, EditOne, Search } from "@mynaui/icons-react";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import Field, { FIELD } from "@/components/Field";
import Modal from "@/components/Modal";
import { EmptyState } from "@/components/PageShell";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { feeFor, percentText, readPercent } from "@/lib/commission";
import { toCsv } from "@/lib/salesReport";
import { useToastStore } from "@/zustand/toastStore";
import { adminDate } from "../../component/AdminTabs";
import { useLang, useT } from "@/i18n/client";

interface ShopRow {
  shop_uid: string;
  shop_name: string;
  owner: string;
  is_blocked: boolean;
  custom_rate: number | null;
  rate: number;
  sales: number;
  earned: number;
  orders: number;
  received: number;
  waiting: number;
  due: number;
}

interface Change {
  id: number;
  shop_uid: string | null;
  shop_name: string | null;
  old_percent: number | null;
  new_percent: number | null;
  note: string | null;
  created_at: string;
}

const FILTERS = ["all", "custom", "default", "off", "owes"] as const;
type Filter = (typeof FILTERS)[number];

async function post(body: object) {
  const res = await fetch("/admin/api/commission", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, message: data.message as string | undefined };
}

// The rate a shop pays, as a small label
function RateTag({ shop, t }: { shop: ShopRow; t: ReturnType<typeof useT> }) {
  if (shop.rate === 0) return <span className="rounded-full bg-page px-2 py-0.5 text-xs font-semibold">{t.commission.noFee}</span>;
  if (shop.custom_rate !== null) {
    return <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">{t.commission.customTag(percentText(shop.rate))}</span>;
  }
  return <span className="rounded-full bg-page px-2 py-0.5 text-xs font-semibold text-muted">{t.commission.defaultTag(percentText(shop.rate))}</span>;
}

// Change one shop's rate: the default, its own rate, or none
function RateModal({ shop, defaultRate, onClose, onSaved }: { shop: ShopRow; defaultRate: number; onClose: () => void; onSaved: () => void }) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const [mode, setMode] = useState<"default" | "custom" | "off">(
    shop.custom_rate === null ? "default" : shop.custom_rate === 0 ? "off" : "custom",
  );
  const [custom, setCustom] = useState(shop.custom_rate && shop.custom_rate > 0 ? String(shop.custom_rate) : "");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const percent = mode === "default" ? defaultRate : mode === "off" ? 0 : readPercent(custom);
  const valid = mode !== "custom" || (percent !== null && percent > 0);

  const save = async () => {
    if (!valid) return addToast(t.commission.enterRate, "error");
    setSaving(true);
    const { ok, message } = await post({
      action: "shop",
      shopUid: shop.shop_uid,
      percent: mode === "default" ? null : mode === "off" ? 0 : percent,
      note,
    });
    setSaving(false);
    if (!ok) return addToast(message || t.common.networkError, "error");
    addToast(t.commission.saved(shop.shop_name), "success");
    onSaved();
  };

  const option = (value: typeof mode, label: string, hint: string, extra?: React.ReactNode) => (
    <label className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${mode === value ? "border-brand bg-brand/5" : "border-line"}`}>
      <input type="radio" name="rate" checked={mode === value} onChange={() => setMode(value)} className="mt-1 h-4 w-4 accent-brand" />
      <span className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-xs text-muted">{hint}</span>
        {extra}
      </span>
    </label>
  );

  return (
    <Modal
      title={t.commission.changeTitle(shop.shop_name)}
      text={t.commission.changeText}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnPlain}>{t.common.cancel}</button>
          <button type="button" onClick={save} disabled={saving || !valid} className={btnPrimary}>{t.common.save}</button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {option("default", t.commission.useDefault(percentText(defaultRate)), t.commission.useDefaultHint)}
        {option(
          "custom",
          t.commission.ownRate,
          t.commission.ownRateHint,
          mode === "custom" && (
            <span className="flex items-center gap-2">
              <input
                type="number" inputMode="decimal" min="0.01" max="50" step="0.01" autoFocus
                value={custom} onChange={(e) => setCustom(e.target.value)}
                aria-label={t.commission.ownRate}
                className="w-28 rounded-lg border border-line bg-white px-3 py-2 outline-none focus:border-brand"
              />
              <span className="font-semibold">%</span>
            </span>
          ),
        )}
        {option("off", t.commission.offLabel, t.commission.offHint)}
        <Field label={t.commission.noteLabel}>
          <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.commission.notePlaceholder} className={FIELD} />
        </Field>
        {percent !== null && valid && (
          <p className="rounded-lg bg-page px-3 py-2 text-sm">{t.commission.example(taka(1000), taka(feeFor(1000, percent)))}</p>
        )}
      </div>
    </Modal>
  );
}

export default function AdminCommissionClient({ defaultRate, shops, changes }: { defaultRate: number; shops: ShopRow[]; changes: Change[] }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<ShopRow | null>(null);
  const [editDefault, setEditDefault] = useState(false);
  const [newDefault, setNewDefault] = useState(String(defaultRate));
  const [shown, setShown] = useState(30);

  const totals = useMemo(
    () => shops.reduce((sum, s) => ({ earned: sum.earned + s.earned, received: sum.received + s.received, due: sum.due + s.due }), { earned: 0, received: 0, due: 0 }),
    [shops],
  );

  const list = shops.filter((s) => {
    if (query.trim() && !`${s.shop_name} ${s.owner}`.toLowerCase().includes(query.trim().toLowerCase())) return false;
    if (filter === "custom") return s.custom_rate !== null && s.custom_rate > 0;
    if (filter === "default") return s.custom_rate === null;
    if (filter === "off") return s.rate === 0;
    if (filter === "owes") return s.due > 0;
    return true;
  });

  const refresh = () => startTransition(() => router.refresh());

  const saveDefault = async (e: React.FormEvent) => {
    e.preventDefault();
    const percent = readPercent(newDefault);
    if (percent === null) return addToast(t.commission.enterRate, "error");
    const { ok, message } = await post({ action: "default", percent });
    if (!ok) return addToast(message || t.common.networkError, "error");
    addToast(t.commission.defaultSaved(percentText(percent)), "success");
    setEditDefault(false);
    refresh();
  };

  const download = () => {
    const rows: (string | number)[][] = [
      [t.commission.shop, t.commission.rateCol, t.commission.rateType, t.commission.ordersCol, t.commission.salesCol, t.commission.earnedCol, t.commission.receivedCol, t.commission.dueCol],
      ...list.map((s) => [
        s.shop_name, s.rate,
        s.custom_rate === null ? t.commission.filters.default : s.rate === 0 ? t.commission.filters.off : t.commission.filters.custom,
        s.orders, s.sales, s.earned, s.received, s.due,
      ]),
    ];
    const blob = new Blob([`﻿${toCsv(rows)}`], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `nashwa-commission-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const changeLine = (c: Change) => {
    const from = c.old_percent === null ? t.commission.theDefault : percentText(c.old_percent);
    const to = c.new_percent === null ? t.commission.theDefault : percentText(c.new_percent);
    return c.shop_uid ? t.commission.shopChange(c.shop_name ?? "", from, to) : t.commission.defaultChange(from, to);
  };

  return (
    <>
      <TabHeader title={t.commission.title} text={t.commission.intro}>
        <button type="button" onClick={download} disabled={list.length === 0} className={btnPlain}>
          <Download size={18} /> {t.commission.download}
        </button>
      </TabHeader>

      <dl className="card grid grid-cols-2 divide-line md:grid-cols-4 md:divide-x">
        <div className="flex flex-col-reverse gap-1 border-b border-r border-line px-4 py-3.5 md:border-0">
          <dt className="text-xs text-muted">{t.commission.defaultRate}</dt>
          <dd className="flex items-center gap-2 text-2xl font-bold leading-tight">
            {percentText(defaultRate)}
            {!editDefault && (
              <button type="button" onClick={() => setEditDefault(true)} aria-label={t.commission.editDefault} title={t.commission.editDefault} className="rounded-lg p-1 text-muted hover:bg-brand/10 hover:text-brand cursor-pointer">
                <EditOne size={18} />
              </button>
            )}
          </dd>
        </div>
        <div className="flex flex-col-reverse gap-1 border-b border-line px-4 py-3.5 md:border-0">
          <dt className="text-xs text-muted">{t.commission.earnedAll}</dt>
          <dd className="text-2xl font-bold leading-tight">{taka(totals.earned)}</dd>
        </div>
        <div className="flex flex-col-reverse gap-1 border-r border-line px-4 py-3.5 md:border-0">
          <dt className="text-xs text-muted">{t.commission.receivedAll}</dt>
          <dd className="text-2xl font-bold leading-tight text-emerald-700">{taka(totals.received)}</dd>
        </div>
        <div className="flex flex-col-reverse gap-1 px-4 py-3.5">
          <dt className="text-xs text-muted">{t.commission.dueAll}</dt>
          <dd className={`text-2xl font-bold leading-tight ${totals.due > 0 ? "text-red-700" : ""}`}>{taka(totals.due)}</dd>
        </div>
      </dl>

      {editDefault && (
        <form onSubmit={saveDefault} className="card flex flex-wrap items-end gap-3 p-4">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            {t.commission.defaultRate}
            <span className="flex items-center gap-2">
              <input type="number" inputMode="decimal" min="0" max="50" step="0.01" autoFocus value={newDefault} onChange={(e) => setNewDefault(e.target.value)} className="w-28 rounded-lg border border-line bg-white px-3 py-2 font-normal outline-none focus:border-brand" />
              %
            </span>
          </label>
          <button type="submit" className={btnPrimary}>{t.common.save}</button>
          <button type="button" onClick={() => setEditDefault(false)} className={btnPlain}>{t.common.cancel}</button>
          <p className="w-full text-xs text-muted">{t.commission.defaultHint}</p>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex w-full min-w-0 items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-brand sm:w-auto sm:flex-1 md:max-w-sm">
          <Search size={18} className="shrink-0 text-muted" />
          <input value={query} onChange={(e) => { setQuery(e.target.value); setShown(30); }} placeholder={t.commission.search} aria-label={t.commission.search} className="w-full bg-transparent text-sm leading-tight outline-none" />
        </label>
        <div className="flex gap-2 overflow-x-auto" role="radiogroup" aria-label={t.commission.filterLabel}>
          {FILTERS.map((f) => (
            <button
              key={f} type="button" role="radio" aria-checked={filter === f}
              onClick={() => { setFilter(f); setShown(30); }}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-sm leading-none cursor-pointer ${filter === f ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-brand"}`}
            >
              {t.commission.filters[f]}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState title={t.commission.noShops} />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {list.slice(0, shown).map((shop) => (
            <li key={shop.shop_uid} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/sales/${shop.shop_uid}`} className="font-semibold leading-tight hover:text-brand">{shop.shop_name}</Link>
                  <RateTag shop={shop} t={t} />
                  {shop.is_blocked && <span className="text-xs font-semibold text-red-700">{t.commission.blocked}</span>}
                </p>
                <p className="text-xs text-muted">{t.commission.ownerLine(shop.owner, shop.orders)}</p>
              </div>
              <dl className="grid grid-cols-4 gap-x-5 text-sm">
                <div><dt className="text-xs text-muted">{t.commission.salesCol}</dt><dd className="font-semibold">{taka(shop.sales)}</dd></div>
                <div><dt className="text-xs text-muted">{t.commission.earnedCol}</dt><dd className="font-semibold">{taka(shop.earned)}</dd></div>
                <div><dt className="text-xs text-muted">{t.commission.receivedCol}</dt><dd className="font-semibold text-emerald-700">{taka(shop.received)}</dd></div>
                <div>
                  <dt className="text-xs text-muted">{t.commission.dueCol}</dt>
                  <dd className={`font-semibold ${shop.due > 0 ? "text-red-700" : ""}`}>{taka(shop.due)}</dd>
                  {shop.waiting > 0 && <dd className="text-2xs text-amber-800">{t.commission.waiting(taka(shop.waiting))}</dd>}
                </div>
              </dl>
              <button type="button" onClick={() => setEditing(shop)} className={btnPlain}>{t.commission.changeRate}</button>
            </li>
          ))}
        </ul>
      )}
      {list.length > shown && <button type="button" onClick={() => setShown(shown + 30)} className={btnPlain}>{t.commission.showMore}</button>}

      {changes.length > 0 && (
        <section className="card p-4">
          <h2 className="text-base font-bold">{t.commission.history}</h2>
          <ul className="mt-2 flex flex-col divide-y divide-line text-sm">
            {changes.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span>
                  {changeLine(c)}
                  {c.note && <span className="text-muted">: {c.note}</span>}
                </span>
                <span className="text-xs text-muted">{adminDate(c.created_at, lang)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing && (
        <RateModal
          shop={editing}
          defaultRate={defaultRate}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            refresh();
          }}
        />
      )}
    </>
  );
}
