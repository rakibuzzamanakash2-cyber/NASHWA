"use client";


import { taka } from "@/lib/taka";
import { useState } from "react";
import { Filter } from "@mynaui/icons-react";
import { CATEGORIES } from "@/lib/categories";
import { useT } from "@/i18n/client";
import { categoryName } from "@/i18n/category";

export interface FilterState {
  tab: "campus" | "explore" | "preorder" | "following";
  minPrice: number;
  maxPrice: number;
  category: string[];
  communityId: string[];
}

interface FilterBarProps {
  onFilterChange: (filters: FilterState) => void;
  communities: { university_uid: string; university_name: string; logo_url?: string | null }[];
  /** Short name of the visitor's campus; adds a first tab that starts selected */
  campusLabel?: string | null;
}

function SearchableDropdown({
  label,
  placeholder,
  value,
  options,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string[];
  options: { value: string; label: string }[];
  onChange: (val: string[]) => void;
}) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const displayValue = value.length === 0
    ? placeholder
    : value.map(v => options.find(o => o.value === v)?.label).filter(Boolean).join(", ");

  return (
    <div className="relative flex flex-col gap-1 w-full z-30">
      <span className="text-2xs font-semibold text-muted">{label}</span>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-left text-xs border border-line bg-white px-3 py-2 flex justify-between items-center rounded-lg font-semibold text-[#1a1a1a]"
      >
        <span className="truncate">{displayValue}</span>
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          className={`transition-transform duration-200 shrink-0 ml-2 ${isOpen ? "rotate-180" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-line z-50 flex flex-col max-h-60 shadow-none rounded-lg animate-in fade-in slide-in-from-top-1 duration-100">
            <div className="p-2 border-b border-[#f4ecea]">
              <input
                type="text"
                placeholder={t.filter.search}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full text-xs border border-line px-2.5 py-1.5 outline-none focus:border-brand bg-[#fafafa] rounded-lg text-[#1a1a1a]"
              />
            </div>
            <div className="flex-1 overflow-y-auto py-1">
              <button
                type="button"
                onClick={() => {
                  onChange([]);
                  setSearch("");
                }}
                className="w-full text-left text-xs px-3 py-2 hover:bg-brand/5 hover:text-brand transition-colors font-semibold"
              >
                {t.filter.clearAll}
              </button>
              {filtered.map((opt) => {
                const isSelected = value.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      const next = isSelected
                        ? value.filter((v) => v !== opt.value)
                        : [...value, opt.value];
                      onChange(next);
                    }}
                    className={`w-full text-left text-xs px-3 py-2 transition-colors flex items-center justify-between ${
                      isSelected
                        ? "bg-brand/10 text-brand font-bold"
                        : "hover:bg-brand/5 hover:text-brand text-gray-700 font-medium"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        readOnly
                        className="accent-brand h-3.5 w-3.5 shrink-0"
                      />
                      <span className="truncate pr-2">{opt.label}</span>
                    </div>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="text-2xs text-center text-muted py-3">{t.filter.noResults}</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function FilterBar({ onFilterChange, communities, campusLabel }: FilterBarProps) {
  const t = useT();
  const [filters, setFilters] = useState<FilterState>({
    tab: campusLabel ? "campus" : "explore",
    minPrice: 0,
    maxPrice: 10000,
    category: [],
    communityId: [],
  });
  const [showFilters, setShowFilters] = useState(false);

  const update = (partial: Partial<FilterState>) => {
    const next = { ...filters, ...partial };
    setFilters(next);
    onFilterChange(next);
  };

  const hasActive =
    filters.category.length > 0 ||
    filters.communityId.length > 0 ||
    filters.minPrice > 0 ||
    filters.maxPrice < 10000;

  const tabs: Array<{ id: FilterState["tab"]; label: string }> = [
    ...(campusLabel ? [{ id: "campus" as const, label: campusLabel }] : []),
    { id: "explore", label: t.filter.explore },
    { id: "preorder", label: t.filter.preorders },
    { id: "following", label: t.filter.following },
  ];

  const categoryOptions = CATEGORIES.map((cat) => ({ value: cat, label: categoryName(t, cat) }));
  const universityOptions = communities.map((c) => ({
    value: c.university_uid,
    label: c.university_name,
  }));

  return (
    <div className="card flex flex-col overflow-visible">
      {/* Tab Row */}
      <div className="px-2 py-1.5 flex justify-between items-center gap-2 text-sm leading-none">
        {/* On narrow phones the tabs scroll sideways so Filter stays visible */}
        <div className="flex gap-0.5 md:gap-1 leading-none min-w-0 overflow-x-auto custom-scrollbar">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => update({ tab: tab.id })}
              aria-pressed={filters.tab === tab.id}
              title={tab.label}
              className={`shrink-0 px-2.5 md:px-3 py-2 cursor-pointer transition-colors font-semibold whitespace-nowrap max-w-28 truncate ${
                filters.tab === tab.id ? "bg-brand/10 text-brand" : "text-muted hover:text-brand"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {hasActive && (
            <button
              onClick={() => update({ minPrice: 0, maxPrice: 10000, category: [], communityId: [] })}
              className="text-brand bg-transparent font-semibold cursor-pointer hover:underline"
            >
              {t.filter.clear}
            </button>
          )}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex justify-center items-center gap-1 px-2 py-2 leading-none text-sm transition cursor-pointer font-semibold ${
              showFilters ? "text-brand" : "hover:text-brand text-[#1a1a1a]"
            }`}
          >
            <Filter size={16} />
            {t.filter.filter}
          </button>
        </div>
      </div>

      {/* Expandable Filter Panel */}
      {showFilters && (
        <div className="p-5 flex flex-col gap-6 border-t border-line animate-in fade-in duration-150 overflow-visible">
          {/* Custom Searchable Dropdowns (stacked vertically / column-wise) */}
          <div className="flex flex-col gap-4 w-full">
            <SearchableDropdown
              label={t.filter.category}
              placeholder={t.filter.selectCategory}
              value={filters.category}
              options={categoryOptions}
              onChange={(val) => update({ category: val })}
            />

            {communities.length > 0 && (
              <SearchableDropdown
                label={t.filter.university}
                placeholder={t.filter.selectUniversity}
                value={filters.communityId}
                options={universityOptions}
                onChange={(val) => update({ communityId: val })}
              />
            )}
          </div>

          {/* Single Price Slider (Dual Thumbs) */}
          <div className="flex flex-col gap-1 w-full max-w-xl">
            <div className="flex justify-between items-center">
              <span className="text-2xs font-bold text-muted">{t.filter.price}</span>
              <span className="text-xs font-semibold text-brand bg-brand/5 px-2 py-0.5 border border-brand/10 rounded-lg">
                {t.filter.priceRange(taka(filters.minPrice), taka(filters.maxPrice))}{filters.maxPrice >= 10000 && "+"}
              </span>
            </div>

            <div className="relative w-full h-5 mt-2 flex items-center">
              {/* Background Track */}
              <div className="absolute w-full h-[2px] bg-gray-200 rounded-lg" />
              
              {/* Active Track Highlight */}
              <div
                className="absolute h-[2px] bg-brand rounded-lg"
                style={{
                  left: `${(filters.minPrice / 10000) * 100}%`,
                  right: `${100 - (filters.maxPrice / 10000) * 100}%`,
                }}
              />

              {/* Min Range Slider */}
              <input
                type="range"
                min={0}
                max={10000}
                step={100}
                value={filters.minPrice}
                onChange={(e) => {
                  const val = Math.min(Number(e.target.value), filters.maxPrice - 100);
                  update({ minPrice: val });
                }}
                className="absolute pointer-events-none appearance-none w-full h-[2px] bg-transparent outline-none top-1/2 -translate-y-1/2 left-0 [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:rounded-full [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:bg-brand [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0"
                style={{ zIndex: filters.minPrice > 8000 ? 5 : 3 }}
              />

              {/* Max Range Slider */}
              <input
                type="range"
                min={0}
                max={10000}
                step={100}
                value={filters.maxPrice}
                onChange={(e) => {
                  const val = Math.max(Number(e.target.value), filters.minPrice + 100);
                  update({ maxPrice: val });
                }}
                className="absolute pointer-events-none appearance-none w-full h-[2px] bg-transparent outline-none top-1/2 -translate-y-1/2 left-0 [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:rounded-full [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:bg-brand [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0"
                style={{ zIndex: 4 }}
              />
            </div>
          </div>

          {/* Selected Pills */}
          {(filters.category.length > 0 || filters.communityId.length > 0) && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-line/70">
              {filters.category.map((cat) => (
                <span
                  key={`cat-${cat}`}
                  className="inline-flex items-center gap-1 bg-brand/5 border border-brand/20 text-brand text-2xs font-semibold px-2.5 py-1 rounded-lg"
                >
                  <span>{categoryName(t, cat)}</span>
                  <button
                    type="button"
                    onClick={() => update({ category: filters.category.filter(c => c !== cat) })}
                    className="hover:text-red-500 font-bold cursor-pointer ml-1 text-2xs"
                  >
                    ✕
                  </button>
                </span>
              ))}
              {filters.communityId.map((id) => {
                const name = communities.find(c => c.university_uid === id)?.university_name || id;
                return (
                  <span
                    key={`uni-${id}`}
                    className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-600 text-2xs font-semibold px-2.5 py-1 rounded-lg"
                  >
                    <span>{name}</span>
                    <button
                      type="button"
                      onClick={() => update({ communityId: filters.communityId.filter(x => x !== id) })}
                      className="hover:text-red-500 font-bold cursor-pointer ml-1 text-2xs"
                    >
                      ✕
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
