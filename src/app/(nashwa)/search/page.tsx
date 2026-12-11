import { getT } from "@/i18n/server";
import { Suspense } from "react";
import SearchResultsClient from "./SearchResultsClient";
import SiteFooter from "@/components/SiteFooter";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.search} - Nashwa`};
}

export const dynamic = "force-dynamic";

export default function SearchPage() {
  return (
    <div className="flex-1 min-w-0 min-h-0 overflow-y-auto custom-scrollbar">
      <div className="max-w-6xl mx-auto px-2 py-3 md:px-4 md:py-5">
        <Suspense fallback={
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl p-4 animate-pulse h-20" />
            ))}
          </div>
        }>
          <SearchResultsClient />
        </Suspense>
        <SiteFooter />
      </div>
    </div>
  );
}
