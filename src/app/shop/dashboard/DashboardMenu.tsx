"use client";

import Link from "next/link";
import { Bell, CalendarArrowDown, ChartColumn, ChatMessages, Cog, ExternalLink, Home, ListCheck, Package, Refresh, UsersGroup } from "@mynaui/icons-react";
import { useT } from "@/i18n/client";

export const TABS = ["overview", "orders", "sales", "customers", "posts", "events", "messages", "notifications", "settings"] as const;
export type DashboardTab = (typeof TABS)[number];

const ITEMS: { id: DashboardTab; Icon: typeof Bell; phone?: boolean }[] = [
  { id: "overview", Icon: Home, phone: true },
  { id: "orders", Icon: ListCheck, phone: true },
  // Not in the phone bar (it is full); phones open it from the overview
  { id: "sales", Icon: ChartColumn },
  { id: "customers", Icon: UsersGroup },
  { id: "posts", Icon: Package, phone: true },
  { id: "messages", Icon: ChatMessages, phone: true },
  { id: "events", Icon: CalendarArrowDown, phone: true },
  { id: "notifications", Icon: Bell },
  { id: "settings", Icon: Cog },
];

interface MenuProps {
  activeTab: DashboardTab;
  onOpen: (tab: DashboardTab) => void;
  counts: Partial<Record<DashboardTab, number>>;
}

interface SideMenuProps extends MenuProps {
  shopUid: string;
  onSwitch: () => void;
  isSwitching: boolean;
}

const LINK = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm cursor-pointer transition-colors";

// Wide screens: the menu on the left
export function SideMenu({ activeTab, onOpen, counts, shopUid, onSwitch, isSwitching }: SideMenuProps) {
  const t = useT();
  return (
    <nav aria-label={t.dash.shopMenu} className="hidden md:flex w-52 lg:w-60 shrink-0 flex-col gap-1 overflow-y-auto custom-scrollbar border-r border-line bg-white p-3">
      {ITEMS.map(({ id, Icon }) => {
        const label = t.dashMenu[id];
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            aria-current={isActive ? "page" : undefined}
            onClick={() => onOpen(id)}
            className={`${LINK} ${isActive ? "bg-brand/10 font-semibold text-brand" : "hover:bg-page"}`}
          >
            <Icon size={20} stroke={1.5} />
            <span className="flex-1 text-left">{label}</span>
            {!!counts[id] && (
              <span className="min-w-5 rounded-full bg-brand px-1.5 py-1 text-center text-xs font-bold leading-none text-white">{counts[id]}</span>
            )}
          </button>
        );
      })}

      <div className="mt-auto flex flex-col gap-1 border-t border-line pt-3">
        <Link href={`/shop/${shopUid}`} target="_blank" className={`${LINK} hover:bg-page`}>
          <ExternalLink size={20} stroke={1.5} /> {t.dash.seeMyShop}
        </Link>
        <button type="button" onClick={onSwitch} disabled={isSwitching} className={`${LINK} hover:bg-page disabled:opacity-50`}>
          <Refresh size={20} stroke={1.5} /> {t.dash.switchToCustomer}
        </button>
      </div>
    </nav>
  );
}

// Phones: the main parts at the bottom. Notifications and settings are in the top bar.
export function BottomMenu({ activeTab, onOpen, counts }: MenuProps) {
  const t = useT();
  return (
    <nav aria-label={t.dash.shopMenu} className="md:hidden flex shrink-0 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      {ITEMS.filter((item) => item.phone).map(({ id, Icon }) => {
        const label = t.dashMenu[id];
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            aria-current={isActive ? "page" : undefined}
            onClick={() => onOpen(id)}
            className={`flex min-h-13 flex-1 flex-col items-center justify-center gap-1 text-2xs leading-none cursor-pointer ${isActive ? "font-bold text-brand" : "text-muted"}`}
          >
            <span className="relative">
              <Icon size={20} stroke={1.5} />
              {!!counts[id] && (
                <span className="absolute -top-1.5 left-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{counts[id]}</span>
              )}
            </span>
            {label}
          </button>
        );
      })}
    </nav>
  );
}

export function TabHeader({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold leading-tight">{title}</h1>
        {text && <p className="text-sm text-muted">{text}</p>}
      </div>
      {children}
    </header>
  );
}
