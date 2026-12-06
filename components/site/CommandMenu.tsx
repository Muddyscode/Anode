"use client";

// The command menu: a small search widget in the header opens it, as do ⌘K / Ctrl K and "/".
// A native modal <dialog> keeps focus inside and closes on Escape; the input is a combobox over
// a grouped listbox, driven by the arrow keys and Enter.

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { flipTheme } from "@/components/app/ThemeSwitch";
import { COMMAND_GROUP_LABEL, COMMANDS, matchCommands, shortcutLabel, type Command, type CommandKind } from "@/lib/nav";
import { Icon } from "./Icon";

interface Ctx {
  open: () => void;
  /** Pages add their own commands (the app adds its assets). */
  setExtra: (c: Command[]) => void;
}

const CommandCtx = createContext<Ctx>({ open: () => {}, setExtra: () => {} });
export const useCommandMenu = () => useContext(CommandCtx);

const ORDER: CommandKind[] = ["action", "asset", "go", "tool", "search"];

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

export function CommandMenuProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [extra, setExtra] = useState<Command[]>([]);
  const listId = useId();

  const open = useCallback(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    setQuery("");
    setActive(0);
    d.showModal();
    setIsOpen(true);
    requestAnimationFrame(() => input.current?.focus());
  }, []);
  const close = useCallback(() => dialog.current?.close(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) close();
        else open();
      } else if (e.key === "/" && !isTyping(e.target) && !dialog.current?.open) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    // Marks the page once the shortcuts are live, so tests (and anything else) can tell.
    document.documentElement.dataset.commands = "ready";
    return () => {
      window.removeEventListener("keydown", onKey);
      delete document.documentElement.dataset.commands;
    };
  }, [open, close]);

  const results = useMemo(() => {
    const found = matchCommands([...COMMANDS, ...extra], query);
    const q = query.trim();
    if (q) found.push({ id: "search", label: `Search assets for “${q}”`, icon: "search", kind: "search", href: `/assets?q=${encodeURIComponent(q)}` });
    return found;
  }, [query, extra]);

  const groups = ORDER.map((k) => ({ kind: k, items: results.filter((r) => r.kind === k) })).filter((g) => g.items.length > 0);
  const flat = groups.flatMap((g) => g.items);

  const run = (c: Command | undefined) => {
    if (!c) return;
    close();
    if (c.id === "theme") flipTheme();
    else if (c.href) router.push(c.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = flat.length;
      if (n) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(flat[active]);
    }
  };

  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  const ctx = useMemo(() => ({ open, setExtra }), [open]);
  let index = -1;

  return (
    <CommandCtx.Provider value={ctx}>
      {children}
      <dialog
        ref={dialog}
        aria-label="Command menu"
        onClose={() => setIsOpen(false)}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="ds-dialog m-0 mx-auto mt-[12vh] w-[min(640px,calc(100vw-32px))] max-w-none overflow-hidden rounded-lg border border-line bg-surface p-0 text-ink shadow-[0_24px_64px_-24px_color-mix(in_srgb,var(--ink)_45%,transparent)]"
      >
        {isOpen && (
          <div className="flex max-h-[min(560px,76vh)] flex-col">
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Icon name="search" className="text-muted" />
              <input
                ref={input}
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-activedescendant={flat.length ? `${listId}-${active}` : undefined}
                aria-autocomplete="list"
                aria-label="Search actions, pages and assets"
                placeholder="Search actions, pages and assets"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                className="h-14 min-w-0 flex-1 border-0 bg-transparent text-card text-ink outline-none placeholder:text-muted"
              />
              <kbd className="rounded-sm border border-line px-[6px] py-[2px] font-mono text-label text-muted">Esc</kbd>
            </div>
            <div id={listId} role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto p-2">
              {groups.map((g) => (
                <div key={g.kind} role="group" aria-labelledby={`${listId}-g-${g.kind}`} className="pb-2">
                  <div id={`${listId}-g-${g.kind}`} className="px-3 pt-3 pb-2 text-small text-muted">
                    {COMMAND_GROUP_LABEL[g.kind]}
                  </div>
                  {g.items.map((c) => {
                    index += 1;
                    const i = index;
                    const on = i === active;
                    return (
                      <div
                        key={c.id}
                        id={`${listId}-${i}`}
                        role="option"
                        aria-selected={on}
                        onMouseMove={() => setActive(i)}
                        onClick={() => run(c)}
                        className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-[10px] transition-colors duration-150 ${on ? "bg-panel text-ink" : "text-ink"}`}
                      >
                        <span className={`flex size-8 items-center justify-center rounded-md border ${on ? "border-line-strong" : "border-line"}`}>
                          <Icon name={c.icon} size={18} />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-body font-medium">{c.label}</span>
                          {c.hint && <span className="truncate text-small text-muted">{c.hint}</span>}
                        </span>
                        <Icon name="arrow" size={16} className={`text-muted transition-[opacity,transform] duration-200 ${on ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"}`} />
                      </div>
                    );
                  })}
                </div>
              ))}
              {flat.length === 0 && <p className="m-0 px-3 py-8 text-center text-body text-muted">Nothing matches. Try “report” or “grade”.</p>}
            </div>
            <div className="hidden items-center gap-4 border-t border-line px-4 py-3 text-small text-muted md:flex">
              <span><kbd className="font-mono">↑ ↓</kbd> to move</span>
              <span><kbd className="font-mono">Enter</kbd> to open</span>
            </div>
          </div>
        )}
      </dialog>
    </CommandCtx.Provider>
  );
}

/** The small search widget in the header. Icon only on phones. */
export function SearchTrigger({ className = "" }: { className?: string }) {
  const { open } = useCommandMenu();
  const [label, setLabel] = useState("Ctrl K");
  useEffect(() => setLabel(shortcutLabel(navigator.platform || navigator.userAgent)), []);
  return (
    <button
      type="button"
      onClick={open}
      aria-label="Search and actions"
      aria-keyshortcuts="Meta+K Control+K"
      aria-haspopup="dialog"
      className={`ds-press group flex h-10 items-center gap-2 rounded-md border border-line bg-surface px-[10px] text-small text-muted transition-colors hover:border-line-strong hover:text-ink lg:w-[200px] ${className}`}
    >
      <Icon name="search" size={18} />
      <span className="hidden flex-1 text-left lg:inline">Search</span>
      <kbd className="hidden rounded-sm border border-line px-[6px] font-mono text-label text-muted lg:inline">{label}</kbd>
    </button>
  );
}
