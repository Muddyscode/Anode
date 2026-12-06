// Navigation and the command menu, in one place, ordered the way an inspection runs:
// capture, the asset register, review, then the report. Tools and reference sit apart.

import type { IconName } from "@/components/site/Icon";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** One line under the label in menus. */
  hint?: string | undefined;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** The work, in order of operations. Shown as top-level links in the app header. */
export const WORK: NavItem[] = [
  { href: "/capture", label: "Capture", icon: "capture", hint: "Photograph a point and grade it" },
  { href: "/assets", label: "Assets", icon: "asset", hint: "Tanks, pipe runs, beams and their points" },
  { href: "/inspections", label: "Inspections", icon: "inspection", hint: "Findings waiting for review" },
  { href: "/reports", label: "Reports", icon: "report", hint: "Sign, download and void" },
];

/** Folded into one "Tools" menu: calculators first, then the reference. */
export const TOOL_GROUPS: NavGroup[] = [
  {
    label: "Calculators",
    items: [
      { href: "/tools/rust-grade", label: "Rust grade explorer", icon: "gauge", hint: "Percent rusted to Ri and severity" },
      { href: "/tools/remaining-life", label: "Remaining life", icon: "clock", hint: "Corrosion rate and next inspection" },
      { href: "/tools/galvanic", label: "Galvanic couple check", icon: "couple", hint: "Which metal corrodes in a joint" },
    ],
  },
  {
    label: "Reference",
    items: [{ href: "/methods", label: "Methods and limits", icon: "book", hint: "Every threshold, the model card, the limits" }],
  },
];

export type CommandKind = "action" | "go" | "tool" | "asset" | "search";

export interface Command {
  id: string;
  label: string;
  icon: IconName;
  kind: CommandKind;
  href?: string;
  /** Extra words that should find this command. */
  keywords?: string;
  hint?: string | undefined;
}

export const COMMAND_GROUP_LABEL: Record<CommandKind, string> = {
  action: "Actions",
  go: "Go to",
  tool: "Tools and reference",
  asset: "Assets",
  search: "Search",
};

export const COMMANDS: Command[] = [
  { id: "start", label: "Start an inspection", icon: "capture", kind: "action", href: "/capture", keywords: "new capture photo grade camera" },
  { id: "add-asset", label: "Add an asset", icon: "plus", kind: "action", href: "/assets/new", keywords: "new tank pipe beam register" },
  { id: "new-report", label: "Build a report", icon: "report", kind: "action", href: "/reports/new", keywords: "new report sign pdf" },
  { id: "theme", label: "Switch light or dark theme", icon: "theme", kind: "action", keywords: "dark light mode appearance" },
  { id: "home", label: "Home", icon: "home", kind: "go", href: "/", keywords: "landing" },
  ...WORK.filter((w) => w.href !== "/capture").map((w) => ({ id: w.href, label: w.label, icon: w.icon, kind: "go" as const, href: w.href, hint: w.hint })),
  { id: "settings", label: "Settings", icon: "settings", kind: "go", href: "/settings", keywords: "inspector name qualification profile account" },
  ...TOOL_GROUPS.flatMap((g) => g.items.map((t) => ({ id: t.href, label: t.label, icon: t.icon, kind: "tool" as const, href: t.href, hint: t.hint }))),
];

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ");

/** Score a command for a query: 0 means no match. Label prefix beats word prefix beats anywhere; keywords count less. */
export function scoreCommand(c: Command, query: string): number {
  const q = norm(query).trim();
  if (!q) return 1;
  const label = norm(c.label);
  const rest = norm(`${c.keywords ?? ""} ${c.hint ?? ""}`);
  const terms = q.split(/\s+/);
  let score = 0;
  for (const t of terms) {
    if (label.startsWith(t)) score += 4;
    else if (new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(label)) score += 3;
    else if (label.includes(t)) score += 2;
    else if (rest.includes(t)) score += 1;
    else return 0;
  }
  return score;
}

/** Matching commands, best first, keeping the given order between equals. */
export function matchCommands(commands: Command[], query: string): Command[] {
  return commands
    .map((c, i) => ({ c, i, s: scoreCommand(c, query) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.c);
}

/** "⌘K" on Apple platforms, "Ctrl K" elsewhere. */
export function shortcutLabel(platform: string): string {
  return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘K" : "Ctrl K";
}
