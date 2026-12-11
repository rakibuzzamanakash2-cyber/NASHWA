"use client";

import { useEffect, useState } from "react";
import type { Institution } from "@/lib/institutionTypes";

// The approved institutions, fetched once per page visit and shared by every picker
let cache: Promise<Institution[]> | null = null;

function load(): Promise<Institution[]> {
  cache ??= fetch("/api/universities")
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((data) => data.universities as Institution[])
    .catch((error) => {
      cache = null; // try again next time
      throw error;
    });
  return cache;
}

export function useInstitutions() {
  const [list, setList] = useState<Institution[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    load()
      .then((items) => current && setList(items))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, []);
  return { institutions: list, loading: list === null && !failed, failed };
}

// Words of a name, short name and city, for search that ignores case and dots
export function matchesInstitution(inst: Institution, query: string): boolean {
  const q = query.toLowerCase().replace(/[.,]/g, "").trim();
  if (!q) return true;
  const hay = `${inst.university_name} ${inst.short_name ?? ""} ${inst.city ?? ""}`.toLowerCase().replace(/[.,]/g, "");
  return q.split(/\s+/).every((word) => hay.includes(word));
}

// Best matches first: the short name exactly, then names that start with the words
export function rankInstitutions(list: Institution[], query: string): Institution[] {
  const q = query.toLowerCase().trim();
  const score = (inst: Institution) =>
    (inst.short_name?.toLowerCase() === q ? 0 : 2) + (inst.university_name.toLowerCase().startsWith(q) ? 0 : 1);
  return list.filter((inst) => matchesInstitution(inst, query)).sort((a, b) => score(a) - score(b));
}
