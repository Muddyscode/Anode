import { describe, expect, it } from "vitest";
import { COMMANDS, matchCommands, scoreCommand, shortcutLabel, TOOL_GROUPS, WORK, type Command } from "./nav";

const ids = (q: string) => matchCommands(COMMANDS, q).map((c) => c.id);

describe("navigation", () => {
  it("lists the work in order of operations", () => {
    expect(WORK.map((w) => w.label)).toEqual(["Capture", "Assets", "Inspections", "Reports"]);
  });
  it("folds every tool into labelled groups, each item with an icon and a hint", () => {
    expect(TOOL_GROUPS.map((g) => g.label)).toEqual(["Calculators", "Reference"]);
    for (const item of TOOL_GROUPS.flatMap((g) => g.items)) {
      expect(item.icon).toBeTruthy();
      expect(item.hint).toBeTruthy();
    }
  });
  it("every command goes somewhere or does something, and ids are unique", () => {
    for (const c of COMMANDS) expect(Boolean(c.href) || c.id === "theme").toBe(true);
    expect(new Set(COMMANDS.map((c) => c.id)).size).toBe(COMMANDS.length);
  });
});

describe("command search", () => {
  it("shows everything for an empty query, in the given order", () => {
    expect(ids("")).toEqual(COMMANDS.map((c) => c.id));
    expect(ids("   ")).toHaveLength(COMMANDS.length);
  });
  it("ranks a label prefix above a word prefix above a keyword", () => {
    const c = (label: string, keywords = ""): Command => ({ id: label, label, keywords, icon: "plus", kind: "go", href: "/" });
    const list = [c("Old reports"), c("Settings", "report"), c("Reports"), c("Unreported")];
    expect(matchCommands(list, "report").map((x) => x.id)).toEqual(["Reports", "Old reports", "Unreported", "Settings"]);
    expect(scoreCommand(c("Reports"), "nothing")).toBe(0);
  });
  it("needs every word to match, ignoring case and punctuation", () => {
    expect(ids("START inspection")[0]).toBe("start");
    expect(ids("start zebra")).toEqual([]);
    expect(ids("galvanic")).toEqual(["/tools/galvanic"]);
  });
  it("finds commands by their keywords", () => {
    expect(ids("dark")).toContain("theme");
    expect(ids("qualification")).toEqual(["settings"]);
  });
  it("ignores punctuation, so regex characters cannot break the search", () => {
    expect(() => ids("(.*[")).not.toThrow();
    expect(ids("(.*[")).toHaveLength(COMMANDS.length);
    expect(ids("report!")[0]).toBe("/reports");
  });
});

describe("shortcut label", () => {
  it("shows the Command key on Apple platforms and Ctrl elsewhere", () => {
    expect(shortcutLabel("MacIntel")).toBe("⌘K");
    expect(shortcutLabel("iPhone")).toBe("⌘K");
    expect(shortcutLabel("Win32")).toBe("Ctrl K");
    expect(shortcutLabel("Linux x86_64")).toBe("Ctrl K");
  });
});
