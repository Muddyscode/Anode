"use client";

import { useEffect, useState } from "react";

type Choice = "system" | "light" | "dark";

export function useTheme(): [Choice, (c: Choice) => void] {
  const [theme, setTheme] = useState<Choice>("system");
  useEffect(() => {
    try {
      const t = localStorage.getItem("anode-theme");
      if (t === "light" || t === "dark") setTheme(t);
    } catch {}
  }, []);
  const set = (c: Choice) => {
    setTheme(c);
    const root = document.documentElement;
    if (c === "system") delete root.dataset.theme;
    else root.dataset.theme = c;
    try {
      if (c === "system") localStorage.removeItem("anode-theme");
      else localStorage.setItem("anode-theme", c);
    } catch {}
  };
  return [theme, set];
}

/** Flip whatever theme is showing now and remember the choice (for the command menu). */
export function flipTheme() {
  const dark = getComputedStyle(document.documentElement).colorScheme.includes("dark");
  const next = dark ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("anode-theme", next);
  } catch {}
}

const Sun = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const Moon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </svg>
);

/** One button that flips light and dark (starting from whatever the system shows). */
export function ThemeToggle() {
  const [, set] = useTheme();
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const read = () => setDark(getComputedStyle(document.documentElement).colorScheme.includes("dark"));
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);
  return (
    <button
      type="button"
      onClick={() => set(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="ds-press flex size-11 items-center justify-center rounded-md border-[1.5px] border-line-strong text-ink hover:border-ink"
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
