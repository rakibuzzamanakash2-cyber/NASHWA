import Link from "next/link";

export type CampusTab = "shops" | "products" | "events" | "board";

// The sections of a campus page. Each is its own address, so links can
// open a section directly (for example ?tab=events).
export default function CampusTabs({
  universityUid,
  active,
  tabs,
}: {
  universityUid: string;
  active: CampusTab;
  tabs: { id: CampusTab; label: string; count?: number }[];
}) {
  return (
    <nav className="card flex gap-1 overflow-x-auto custom-scrollbar px-2 py-1.5 text-sm leading-none">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.id === "shops" ? `/university/${universityUid}` : `/university/${universityUid}?tab=${tab.id}`}
          aria-current={active === tab.id ? "page" : undefined}
          scroll={false}
          className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 font-semibold transition-colors ${
            active === tab.id ? "bg-brand/10 text-brand" : "text-muted hover:text-brand"
          }`}
        >
          {tab.label}
          {tab.count !== undefined && <span className="ml-1.5 text-xs font-normal">{tab.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
