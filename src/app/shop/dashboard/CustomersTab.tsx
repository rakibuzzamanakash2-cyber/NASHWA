"use client";

import { useEffect, useMemo, useState } from "react";
import { ChatMessages, Download, Search } from "@mynaui/icons-react";
import { EmptyState } from "@/components/PageShell";
import { orderDate } from "@/components/OrderCard";
import { btnPlain } from "@/lib/buttons";
import { taka } from "@/lib/taka";
import { toCsv } from "@/lib/salesReport";
import { TabHeader } from "./DashboardMenu";
import { useLang, useT } from "@/i18n/client";

export interface Customer {
  key: string;
  buyer_uid: string | null;
  name: string;
  phone: string;
  email: string;
  city: string;
  orders: number;
  completed: number;
  cancelled: number;
  spent: number;
  first_order: string;
  last_order: string;
}

const SORTS = ["spent", "recent", "orders"] as const;
type Sort = (typeof SORTS)[number];

interface CustomersTabProps {
  canMessage: (buyerUid: string) => boolean;
  onMessage: (buyerUid: string) => void;
}

export default function CustomersTab({ canMessage, onMessage }: CustomersTabProps) {
  const t = useT();
  const lang = useLang();
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("spent");
  const [shown, setShown] = useState(30);

  useEffect(() => {
    let live = true;
    fetch("/shop/api/customers")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => live && setCustomers(data.customers))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    const found = (customers ?? []).filter((c) =>
      !q || [c.name, c.phone, c.email, c.city].some((v) => v?.toLowerCase().includes(q)),
    );
    const by: Record<Sort, (a: Customer, b: Customer) => number> = {
      spent: (a, b) => b.spent - a.spent || b.last_order.localeCompare(a.last_order),
      recent: (a, b) => b.last_order.localeCompare(a.last_order),
      orders: (a, b) => b.orders - a.orders || b.spent - a.spent,
    };
    return [...found].sort(by[sort]);
  }, [customers, search, sort]);

  const all = customers ?? [];
  const returning = all.filter((c) => c.completed >= 2).length;
  const totalSpent = all.reduce((sum, c) => sum + c.spent, 0);
  const buyers = all.filter((c) => c.completed > 0).length;

  const download = () => {
    const rows: (string | number)[][] = [
      [t.customers.name, t.customers.phone, t.customers.email, t.customers.city, t.customers.ordersCol, t.customers.deliveredCol, t.customers.cancelledCol, t.customers.spentCol, t.customers.firstOrder, t.customers.lastOrder],
      ...list.map((c) => [c.name, c.phone, c.email, c.city, c.orders, c.completed, c.cancelled, c.spent, c.first_order.slice(0, 10), c.last_order.slice(0, 10)]),
    ];
    const blob = new Blob([`﻿${toCsv(rows)}`], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `nashwa-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <>
      <TabHeader title={t.customers.title} text={t.customers.intro}>
        <button type="button" onClick={download} disabled={list.length === 0} className={btnPlain}>
          <Download size={18} /> {t.customers.download}
        </button>
      </TabHeader>

      {failed && <EmptyState title={t.customers.loadFailed} text={t.common.networkError} />}
      {!failed && !customers && <p className="py-10 text-center text-sm text-muted">{t.common.loading}</p>}

      {customers && customers.length === 0 && <EmptyState title={t.customers.none} text={t.customers.noneText} />}

      {customers && customers.length > 0 && (
        <>
          <dl className="card grid grid-cols-3 divide-x divide-line">
            {[
              { label: t.customers.people, value: all.length },
              { label: t.customers.cameBack, value: returning },
              { label: t.customers.avgSpend, value: taka(buyers ? Math.round(totalSpent / buyers) : 0) },
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse px-3 py-3.5 md:px-5">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-xl font-bold leading-tight md:text-2xl">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex w-full min-w-0 items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-brand sm:w-auto sm:flex-1 md:max-w-sm">
              <Search size={18} className="shrink-0 text-muted" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setShown(30);
                }}
                placeholder={t.customers.search}
                aria-label={t.customers.search}
                className="w-full bg-transparent text-sm leading-tight outline-none"
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">{t.customers.sortBy}</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-lg border border-line bg-white px-3 py-2.5 outline-none focus:border-brand">
                {SORTS.map((s) => <option key={s} value={s}>{t.customers.sort[s]}</option>)}
              </select>
            </label>
          </div>

          {list.length === 0 ? (
            <EmptyState title={t.customers.noMatch(search)} text={t.dash.checkSpellingOrTry} />
          ) : (
            <ul className="card divide-y divide-line overflow-hidden">
              {list.slice(0, shown).map((c) => (
                <li key={c.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <div className="min-w-0 flex-1 basis-52">
                    <p className="flex flex-wrap items-center gap-2 font-semibold leading-tight">
                      {c.name}
                      {c.completed >= 2 && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">{t.customers.regular}</span>}
                    </p>
                    <p className="truncate text-sm">
                      <a href={`tel:${c.phone}`} className="hover:text-brand hover:underline">{c.phone}</a>
                      {c.city && <span className="text-muted">, {c.city}</span>}
                    </p>
                    <p className="truncate text-xs text-muted">{c.email}</p>
                  </div>
                  <div className="text-sm">
                    <p className="font-bold">{taka(c.spent)}</p>
                    <p className="text-xs text-muted">{t.customers.ordersLine(c.orders, c.completed)}</p>
                  </div>
                  <div className="text-xs text-muted sm:w-40">{t.customers.lastLine(orderDate(c.last_order, lang))}</div>
                  {c.buyer_uid && canMessage(c.buyer_uid) && (
                    <button type="button" onClick={() => onMessage(c.buyer_uid as string)} aria-label={t.customers.messageX(c.name)} title={t.customers.message} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted cursor-pointer hover:bg-brand/10 hover:text-brand">
                      <ChatMessages size={20} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {list.length > shown && (
            <button type="button" onClick={() => setShown(shown + 30)} className={btnPlain}>{t.customers.showMore}</button>
          )}
        </>
      )}
    </>
  );
}
