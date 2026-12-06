"use client";

// Grouped navigation: a "Tools" disclosure for desktop headers and one sheet for phones. Each group
// has a visible label; every item has an icon and one line of explanation.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { TOOL_GROUPS, type NavGroup, type NavItem } from "@/lib/nav";
import { ThemeToggle } from "@/components/app/ThemeSwitch";
import { Icon } from "./Icon";

export const isHere = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

function useDismiss(open: boolean, close: () => void, root: React.RefObject<HTMLElement | null>) {
  const path = usePathname();
  useEffect(close, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => root.current && !root.current.contains(e.target as Node) && close();
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open, close, root]);
}

function GroupList({ group, path, compact = false }: { group: NavGroup; path: string; compact?: boolean }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-1">
      <div id={id} className="px-3 pb-1 text-small text-muted">{group.label}</div>
      {group.items.map((item) => (
        <MenuLink key={item.href} item={item} on={isHere(path, item.href)} compact={compact} />
      ))}
    </div>
  );
}

function MenuLink({ item, on, compact }: { item: NavItem; on: boolean; compact: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={on ? "page" : undefined}
      className={`group flex ${compact ? "items-center" : "items-start"} gap-3 rounded-md px-3 py-[10px] text-ink no-underline transition-colors duration-150 hover:bg-panel ${on ? "bg-panel" : ""}`}
    >
      <span className="flex size-9 items-center justify-center rounded-md border border-line bg-surface transition-colors group-hover:border-line-strong">
        <Icon name={item.icon} size={18} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-body font-medium">{item.label}</span>
        {!compact && item.hint && <span className="text-small text-muted">{item.hint}</span>}
      </span>
    </Link>
  );
}

/** Desktop: one "Tools" button that opens the calculators and the reference, grouped and labelled. */
export function ToolsMenu({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panel = useId();
  useDismiss(open, () => setOpen(false), root);
  // Keep the panel inside the window: slide it left when the button sits near the right edge.
  useLayoutEffect(() => {
    if (!open || !root.current || !panelRef.current) return setShift(0);
    const place = () => {
      const left = root.current!.getBoundingClientRect().left;
      const w = panelRef.current!.offsetWidth;
      setShift(Math.min(0, document.documentElement.clientWidth - 16 - left - w));
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);
  const here = TOOL_GROUPS.some((g) => g.items.some((i) => isHere(path, i.href)));
  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-body font-medium transition-colors hover:bg-panel hover:text-ink ${here || open ? "text-ink" : "text-muted"}`}
      >
        <Icon name="tools" size={18} />
        <span className={compact ? "sr-only @6xl:not-sr-only" : ""}>Tools</span>
        <Icon name="chevron" size={16} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <div
        ref={panelRef}
        id={panel}
        hidden={!open}
        style={{ left: shift }}
        className="ds-pop absolute top-[calc(100%+8px)] z-50 grid w-[min(600px,calc(100vw-32px))] grid-cols-[1.4fr_1fr] gap-4 rounded-lg border border-line bg-surface p-3 shadow-[0_24px_48px_-24px_color-mix(in_srgb,var(--ink)_40%,transparent)]"
      >
        {TOOL_GROUPS.map((g) => (
          <GroupList key={g.label} group={g} path={path} />
        ))}
      </div>
    </div>
  );
}

/** Phones: a menu button that opens every group in one sheet. */
export function MobileMenu({ groups, cta }: { groups: NavGroup[]; cta?: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useId();
  useDismiss(open, () => setOpen(false), root);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  return (
    <div ref={root}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        className="ds-press flex size-10 items-center justify-center rounded-md border border-line bg-surface text-ink"
      >
        <Icon name={open ? "close" : "menu"} size={20} />
      </button>
      <div
        id={panel}
        hidden={!open}
        className="ds-sheet fixed inset-x-0 top-[var(--header-h,64px)] bottom-0 z-50 overflow-y-auto border-t border-line bg-ground px-4 pt-4 pb-10"
      >
        <nav aria-label="Menu" className="flex flex-col gap-6">
          {groups.map((g) => (
            <GroupList key={g.label} group={g} path={path} compact />
          ))}
          <div className="flex items-center justify-between gap-3 border-t border-line px-3 pt-6">
            <span className="text-body text-muted">Theme</span>
            <ThemeToggle />
          </div>
          {cta}
        </nav>
      </div>
    </div>
  );
}
