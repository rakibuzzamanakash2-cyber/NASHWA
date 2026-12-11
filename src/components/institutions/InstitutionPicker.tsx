"use client";

import { useId, useState } from "react";
import { Search } from "@mynaui/icons-react";
import { useT } from "@/i18n/client";
import type { Institution } from "@/lib/institutionTypes";
import { rankInstitutions, useInstitutions } from "./useInstitutions";

const SHOWN = 8;

// Search-as-you-type choice of an institution, for long lists where a dropdown
// would be hundreds of lines. Arrow keys move, Enter picks, Escape closes.
export default function InstitutionPicker({
  value,
  onChange,
  onAddMissing,
  label,
}: {
  value: Institution | null;
  onChange: (institution: Institution | null) => void;
  /** Shown as the last line: "Not on the list? Add it" */
  onAddMissing?: () => void;
  label: string;
}) {
  const t = useT();
  const { institutions, loading } = useInstitutions();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const matches = institutions ? rankInstitutions(institutions, query).slice(0, SHOWN) : [];

  const pick = (inst: Institution) => {
    onChange(inst);
    setQuery("");
    setOpen(false);
  };

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-3 py-2.5">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{value.university_name}</span>
          <span className="text-xs text-muted">{[t.inst[value.institution_type], value.city].filter(Boolean).join(", ")}</span>
        </span>
        <button type="button" onClick={() => onChange(null)} className="shrink-0 text-sm text-brand hover:underline cursor-pointer">{t.inst.change}</button>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 focus-within:border-brand">
        <Search size={18} className="shrink-0 text-muted" />
        <input
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
          value={query}
          disabled={loading}
          placeholder={loading ? t.dash.loading : t.inst.pick}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(i + 1, matches.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && open && matches[active]) {
              e.preventDefault();
              pick(matches[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className="w-full bg-transparent text-sm leading-tight outline-none"
        />
      </div>
      {open && !loading && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-line bg-white shadow-lg">
          <ul id={listId} role="listbox" aria-label={label} className="max-h-72 overflow-y-auto">
            {matches.map((inst, i) => (
              <li
                key={inst.university_uid}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(inst)}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-3 py-2 ${i === active ? "bg-brand/10" : ""}`}
              >
                <span className="block text-sm font-semibold">{inst.university_name}</span>
                <span className="text-xs text-muted">
                  {[inst.short_name, t.inst[inst.institution_type], inst.city].filter(Boolean).join(", ")}
                </span>
              </li>
            ))}
            {matches.length === 0 && <li className="px-3 py-3 text-sm text-muted">{t.inst.noMatch}</li>}
          </ul>
          {onAddMissing && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setOpen(false);
                onAddMissing();
              }}
              className="w-full border-t border-line px-3 py-2.5 text-left text-sm font-semibold text-brand hover:bg-brand/5 cursor-pointer"
            >
              {t.inst.notListed}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
