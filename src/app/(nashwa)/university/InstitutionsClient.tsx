"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Photo from "@/components/Photo";
import { PlusCircle, Search } from "@mynaui/icons-react";
import { EmptyState } from "@/components/PageShell";
import AddInstitutionModal from "@/components/institutions/AddInstitutionModal";
import { matchesInstitution } from "@/components/institutions/useInstitutions";
import { btnPlain } from "@/lib/buttons";
import { INSTITUTION_TYPES, type Institution, type InstitutionType } from "@/lib/institutionTypes";
import { useT } from "@/i18n/client";

export type InstitutionRow = Institution & { shop_count: number };

// A shown list is capped so a phone isn't asked to draw 250 cards at once
const PAGE = 60;

export default function InstitutionsClient({
  institutions,
  myUniversity,
  loggedIn,
}: {
  institutions: InstitutionRow[];
  myUniversity: string | null;
  loggedIn: boolean;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<InstitutionType | "all">("all");
  const [shown, setShown] = useState(PAGE);
  const [adding, setAdding] = useState(false);

  // Only kinds that have places on the list get a filter button
  const counts = useMemo(() => {
    const byType = new Map<InstitutionType, number>();
    for (const inst of institutions) byType.set(inst.institution_type, (byType.get(inst.institution_type) ?? 0) + 1);
    return byType;
  }, [institutions]);

  const matching = institutions.filter((inst) => (type === "all" || inst.institution_type === type) && matchesInstitution(inst, query));
  const withShops = matching.filter((inst) => inst.shop_count > 0);
  const withoutShops = matching.filter((inst) => inst.shop_count === 0);
  const visibleWithout = withoutShops.slice(0, Math.max(0, shown - withShops.length));

  const choose = (next: InstitutionType | "all") => {
    setType(next);
    setShown(PAGE);
  };

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-brand md:w-96">
            <Search size={18} className="shrink-0 text-muted" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShown(PAGE);
              }}
              placeholder={t.inst.search}
              aria-label={t.inst.searchLabel}
              className="w-full bg-transparent text-sm leading-tight outline-none"
            />
          </label>
          <button type="button" onClick={() => setAdding(true)} className={`${btnPlain} md:ml-auto`}>
            <PlusCircle size={18} /> {t.inst.add}
          </button>
        </div>
        <div role="radiogroup" aria-label={t.inst.kind} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {(["all", ...INSTITUTION_TYPES.filter((k) => counts.has(k))] as const).map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={type === option}
              onClick={() => choose(option)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm whitespace-nowrap cursor-pointer ${
                type === option ? "border-brand bg-brand font-semibold text-white" : "border-line bg-white hover:border-brand"
              }`}
            >
              {option === "all" ? t.inst.all : t.inst[option]}
              <span className={`ml-1.5 text-xs ${type === option ? "text-white/80" : "text-muted"}`}>
                {option === "all" ? institutions.length : counts.get(option)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {matching.length === 0 ? (
        <EmptyState title={t.inst.nothingFound} text={t.inst.nothingFoundText}>
          <button type="button" onClick={() => setAdding(true)} className={btnPlain}>{t.inst.add}</button>
        </EmptyState>
      ) : (
        <>
          {withShops.length > 0 && (
            <Section title={t.inst.withShops} items={withShops} myUniversity={myUniversity} />
          )}
          {visibleWithout.length > 0 && (
            <Section title={t.inst.noShopsYet} items={visibleWithout} myUniversity={myUniversity} quiet />
          )}
          {withShops.length + visibleWithout.length < matching.length && (
            <button type="button" onClick={() => setShown((n) => n + PAGE)} className={`${btnPlain} self-center`}>
              {t.inst.showMore(matching.length - withShops.length - visibleWithout.length)}
            </button>
          )}
          <p className="text-center text-sm text-muted">
            {t.inst.missing}{" "}
            <button type="button" onClick={() => setAdding(true)} className="font-semibold text-brand hover:underline cursor-pointer">{t.inst.addShort}</button>
          </p>
        </>
      )}

      {adding && <AddInstitutionModal loggedIn={loggedIn} initialName={query} onClose={() => setAdding(false)} />}
    </>
  );
}

function Section({ title, items, myUniversity, quiet = false }: { title: string; items: InstitutionRow[]; myUniversity: string | null; quiet?: boolean }) {
  const t = useT();
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-sm font-bold text-muted">{title}</h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {items.map((inst) => (
          <Link
            key={inst.university_uid}
            href={`/university/${inst.university_uid}`}
            className={`card group flex items-center gap-3.5 p-3.5 transition-colors hover:border-brand ${quiet ? "bg-white/70" : ""}`}
          >
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand/10 text-xs font-bold text-brand">
              <Photo
                src={inst.logo_url}
                alt=""
                fill
                sizes="56px"
                className="object-cover"
                // Without a logo, its short name stands in
                fallback={<span className="px-1 text-center leading-tight">{(inst.short_name ?? inst.university_name).slice(0, 6)}</span>}
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold leading-tight group-hover:text-brand">{inst.university_name}</h3>
              <p className="mt-0.5 text-xs text-muted">
                {[t.inst[inst.institution_type], inst.city, inst.shop_count > 0 ? t.inst.shopCount(inst.shop_count) : null].filter(Boolean).join(", ")}
              </p>
              {myUniversity === inst.university_uid && <p className="text-xs font-semibold text-brand">{t.lists.yourUniversity}</p>}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
