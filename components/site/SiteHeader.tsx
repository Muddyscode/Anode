"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnodeMark } from "@/components/ds";
import { ThemeToggle } from "@/components/app/ThemeSwitch";
import { TOOL_GROUPS, WORK } from "@/lib/nav";
import { SearchTrigger } from "./CommandMenu";
import { MobileMenu, ToolsMenu } from "./NavMenus";
import { WinLink } from "./WinLink";

const PHONE_GROUPS = [{ label: "Inspect", items: WORK }, ...TOOL_GROUPS];

/** Public pages' header: sits on the page, then gains a panel and a hairline once you scroll. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      style={{ ["--header-h" as string]: "72px" }}
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300 ${
        scrolled ? "ds-grain border-line" : "border-transparent bg-ground"
      }`}
    >
      <span aria-hidden="true" className="ds-progress absolute inset-x-0 bottom-[-1px] h-px origin-left scale-x-0 bg-ink" />
      <div className="mx-auto flex h-[72px] max-w-[1240px] items-center gap-2 px-4 md:px-12">
        <Link href="/" className="group mr-2 flex items-center gap-2 text-ink no-underline md:mr-6" aria-label="Anode home">
          <span className="transition-transform duration-500 group-hover:rotate-[-12deg]">
            <AnodeMark size={30} />
          </span>
          <span className="text-[24px] leading-none font-bold tracking-[-0.045em]">anode</span>
        </Link>
        <nav aria-label="Main" className="hidden md:flex">
          <ToolsMenu />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <SearchTrigger />
          <span className="hidden md:block">
            <ThemeToggle />
          </span>
          <span className="hidden md:block">
            <WinLink href="/assets" label="Open the app" win="Let’s get to work" size="sm" />
          </span>
          <span className="md:hidden">
            <MobileMenu
              groups={PHONE_GROUPS}
              cta={<WinLink href="/capture" label="Start an inspection" win="One photo to a grade" className="justify-center" />}
            />
          </span>
        </div>
      </div>
    </header>
  );
}
