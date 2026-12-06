"use client";

import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/site/Icon";
import { AnodeMark } from "./AnodeMark";
import { Button } from "./Button";

export type Section = "assets" | "inspections" | "reports" | "tools";

export interface AppHeaderProps {
  /** Breadcrumb levels, parent first: ["Tank T-04", "Point 3"]. The last is the current level. */
  breadcrumb: string[];
  /** Plain mono text: "SAVED 22:31", "SAVING", later "OFFLINE, WILL SYNC". */
  saveStatus: string;
  /** Account initials for the account plate. */
  initials: string;
  /** Desktop navigation: the current section. */
  current?: Section;
  homeHref?: string;
  onNewInspection?: () => void;
  onAccount?: () => void;
  /** The small search widget (opens the command menu). Shown on phone and desktop. */
  search?: ReactNode;
  /** Folded menus after the section links (the Tools menu). */
  menu?: ReactNode;
  /** Replaces the default New inspection button. */
  action?: ReactNode;
}

const NAV: { key: Section; label: string; href: string; icon: IconName }[] = [
  { key: "assets", label: "Assets", href: "/assets", icon: "asset" },
  { key: "inspections", label: "Inspections", href: "/inspections", icon: "inspection" },
  { key: "reports", label: "Reports", href: "/reports", icon: "report" },
];

function AccountPlate({ initials, onAccount }: { initials: string; onAccount?: (() => void) | undefined }) {
  return (
    <button
      type="button"
      aria-label="Account menu"
      onClick={onAccount}
      className="size-[34px] shrink-0 rounded-lg border border-line-strong bg-surface font-mono text-[12px] font-bold text-ink"
    >
      {initials}
    </button>
  );
}

/**
 * Header on panel with brushed grain, 1px line bottom edge, 56px tall.
 * Phone: mark, breadcrumb, save status, account plate.
 * Desktop (container 768px and wider): mark and wordmark, Assets / Inspections / Reports with icons, the Tools menu, search, New inspection, save status, account.
 */
export function AppHeader({ breadcrumb, saveStatus, initials, current, homeHref = "/", onNewInspection, onAccount, search, menu, action }: AppHeaderProps) {
  const parents = breadcrumb.slice(0, -1);
  const here = breadcrumb.at(-1) ?? "";
  return (
    <div className="@container">
    <header className="ds-grain flex h-14 items-center gap-3 border-b border-line px-4 @3xl:px-12">
      <a href={homeHref} aria-label="Anode home" className="flex shrink-0 items-center gap-2 text-ink no-underline @3xl:mr-6">
        <AnodeMark size={30} />
        <span className="hidden text-[22px] leading-[28px] font-bold tracking-[-0.03em] @3xl:inline" aria-hidden="true">
          anode
        </span>
      </a>

      {/* Phone: breadcrumb, truncating from the left on narrow screens. */}
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 justify-start @3xl:hidden">
        <div dir="rtl" className="min-w-0 overflow-hidden font-mono text-[12px] tracking-[0.08em] text-ellipsis whitespace-nowrap uppercase">
          <span dir="ltr">
            {parents.length > 0 && <span className="text-muted">{parents.join(" / ")} / </span>}
            <span className="text-ink" aria-current="page">{here}</span>
          </span>
        </div>
      </nav>

      {/* Desktop: the work in order, the folded tools menu, search and the primary action. */}
      <nav aria-label="Main" className="hidden flex-1 items-center gap-1 @3xl:flex">
        {NAV.map((item) => (
          <a
            key={item.key}
            href={item.href}
            aria-current={current === item.key ? "page" : undefined}
            title={item.label}
            className={`flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-body font-medium no-underline transition-colors hover:bg-panel hover:text-ink ${current === item.key ? "bg-panel text-ink" : "text-muted"}`}
          >
            <Icon name={item.icon} size={18} />
            <span className="sr-only @6xl:not-sr-only">{item.label}</span>
          </a>
        ))}
        {menu}
        <span className="ml-auto" />
      </nav>
      {search}
      <span className="hidden @3xl:inline-flex">{action ?? <Button onClick={onNewInspection}>New inspection</Button>}</span>

      <span key={saveStatus} className="ds-flash shrink-0 font-mono @3xl:@max-5xl:sr-only text-[11px] tracking-[0.08em] text-muted" role="status">
        {saveStatus}
      </span>
      <AccountPlate initials={initials} onAccount={onAccount} />
    </header>
    </div>
  );
}
