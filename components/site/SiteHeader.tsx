"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnodeMark } from "@/components/ds";
import { ThemeToggle } from "@/components/app/ThemeSwitch";

const LINKS = [
  { href: "/tools", label: "Tools" },
  { href: "/methods", label: "Methods" },
];

/** Public pages' header: sits on the page, then gains a panel and a hairline once you scroll. */
export function SiteHeader() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300 ${
        scrolled ? "ds-grain border-line" : "border-transparent bg-ground"
      }`}
    >
      <span aria-hidden="true" className="ds-progress absolute inset-x-0 bottom-[-1px] h-px origin-left scale-x-0 bg-cobalt" />
      <div className="mx-auto flex h-[72px] max-w-[1240px] items-center gap-2 px-4 md:px-12">
        <Link href="/" className="group mr-auto flex items-center gap-2 text-ink no-underline" aria-label="Anode home">
          <span className="transition-transform duration-500 group-hover:rotate-[-12deg]">
            <AnodeMark size={30} />
          </span>
          <span className="hidden text-[24px] leading-none font-bold tracking-[-0.04em] sm:inline">anode</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 md:gap-2">
          {LINKS.map((l) => {
            const on = path === l.href || path.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={on ? "page" : undefined}
                className={`ds-underline relative px-2 py-2 text-[15px] font-medium no-underline md:px-3 ${on ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                {l.label}
              </Link>
            );
          })}
          <span className="mx-1 hidden md:block">
            <ThemeToggle />
          </span>
          <Link
            href="/assets"
            className="ds-press ml-1 inline-flex h-11 items-center gap-2 rounded-md bg-cobalt px-[14px] text-button whitespace-nowrap text-on-cobalt no-underline sm:px-[18px]"
          >
            Open the app <span className="ds-arrow" aria-hidden="true">→</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
