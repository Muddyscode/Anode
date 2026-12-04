import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LEAD } from "@/components/app/ui";
import { Reveal } from "@/components/landing/Reveal";

export const metadata: Metadata = { title: "Tools", description: "Free corrosion engineering calculators: rust grade, remaining life, galvanic couples." };

const BANDS = ["var(--sev-1)", "var(--sev-1)", "var(--sev-2)", "var(--sev-2)", "var(--sev-3)", "var(--sev-4)"];

const TOOLS: { href: string; title: string; body: string; art: ReactNode }[] = [
  {
    href: "/tools/rust-grade",
    title: "Rust grade explorer",
    body: "Percent of area rusted to ISO 4628-3 Ri, severity and escalations, on the same rules the app grades by.",
    art: (
      <div className="flex h-full items-end gap-2">
        {BANDS.map((c, i) => (
          <span key={i} className="flex-1 rounded-sm transition-[height] duration-500 ease-out group-hover:h-full" style={{ background: c, height: `${22 + i * 13}%` }} />
        ))}
      </div>
    ),
  },
  {
    href: "/tools/remaining-life",
    title: "Remaining life",
    body: "Long and short-term corrosion rates from thickness readings, remaining life and the next inspection date. Millimetres or inches.",
    art: (
      <svg viewBox="0 0 200 100" className="size-full" aria-hidden="true" preserveAspectRatio="none">
        <line x1="0" y1="78" x2="200" y2="78" stroke="var(--sev-4)" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d="M0 12 L70 26 L120 38 L200 70" fill="none" stroke="var(--line-strong)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path className="ds-tool-line" d="M0 12 L70 26 L120 38 L200 70" fill="none" stroke="var(--cobalt)" strokeWidth="3" pathLength={100} vectorEffect="non-scaling-stroke" />
        {[
          [0, 12],
          [70, 26],
          [120, 38],
        ].map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r="4" fill="var(--ink)" />
        ))}
      </svg>
    ),
  },
  {
    href: "/tools/galvanic",
    title: "Galvanic couple check",
    body: "Pick two metals and the area ratio. See which one corrodes, the potential difference and what to do about the joint.",
    art: (
      <div className="relative h-full">
        <span className="absolute top-1/2 right-0 left-0 h-px bg-line-strong" />
        <span className="absolute top-[calc(50%-3px)] left-[30%] h-[6px] w-[48%] origin-left rounded-sm bg-cobalt transition-transform duration-500 ease-out group-hover:scale-x-[0.6]" />
        <span className="absolute top-[calc(50%-8px)] left-[30%] size-4 -translate-x-1/2 rounded-full border-2 border-ink bg-surface" />
        <span className="absolute top-[calc(50%-8px)] left-[78%] size-4 -translate-x-1/2 rounded-full border-2 border-ink bg-surface transition-[left] duration-500 ease-out group-hover:left-[58.8%]" />
      </div>
    ),
  },
];

export default function Tools() {
  return (
    <main className="mx-auto flex max-w-[1240px] flex-col gap-16 px-4 pt-12 pb-32 md:px-12 md:pt-20">
      <div className="ds-enter flex max-w-[760px] flex-col gap-5">
        <h1 className="m-0 text-balance text-[44px] leading-[46px] font-bold tracking-[-0.045em] text-ink md:text-[72px] md:leading-[72px]">Tools for the walkdown.</h1>
        <p className={`m-0 ${LEAD} text-muted`}>
          Free calculators for the numbers a corrosion engineer reaches for between photos. They run in your browser, show their working, and cite where the method comes from.
        </p>
      </div>
      <ul className="m-0 grid list-none gap-6 p-0 md:grid-cols-3">
        {TOOLS.map((t, i) => (
          <Reveal as="li" key={t.href} index={i}>
            <Link href={t.href} className="ds-lift group flex h-full flex-col overflow-hidden rounded-md border border-line bg-surface text-ink no-underline">
              <div className="ds-grain h-44 border-b border-line p-6">{t.art}</div>
              <div className="flex flex-1 flex-col gap-3 p-6">
                <h2 className="m-0 flex items-center justify-between gap-3 text-[24px] leading-[30px] font-bold tracking-[-0.025em]">
                  {t.title}
                  <span className="ds-arrow text-muted" aria-hidden="true">→</span>
                </h2>
                <p className="m-0 text-[16px] leading-[24px] text-muted">{t.body}</p>
              </div>
            </Link>
          </Reveal>
        ))}
      </ul>
    </main>
  );
}
