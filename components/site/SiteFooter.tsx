import Link from "next/link";
import { GRADING_RULES_VERSION, STANDARD } from "@/lib/grading";
import { BASELINE } from "@/lib/vision/measure";
import { Reveal } from "@/components/landing/Reveal";
import { ThemeToggle } from "@/components/app/ThemeSwitch";

const COLUMNS: { title: string; links: { href: string; label: string; external?: boolean }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/capture", label: "Start an inspection" },
      { href: "/assets", label: "Asset register" },
      { href: "/reports", label: "Signed reports" },
    ],
  },
  {
    title: "Tools",
    links: [
      { href: "/tools/rust-grade", label: "Rust grade explorer" },
      { href: "/tools/remaining-life", label: "Remaining life" },
      { href: "/tools/galvanic", label: "Galvanic couple check" },
    ],
  },
  {
    title: "Engineering",
    links: [
      { href: "/methods", label: "Methods and limits" },
      { href: "https://github.com/Muddyscode/Anode", label: "Source code", external: true },
      { href: "https://github.com/Muddyscode/Anode/blob/main/docs/decisions.md", label: "Decision log", external: true },
    ],
  },
  {
    title: "Standards cited",
    links: [
      { href: "https://www.iso.org/search.html?q=ISO%204628-3", label: "ISO 4628-3, rust grade", external: true },
      { href: "https://www.iso.org/search.html?q=ISO%204628-1", label: "ISO 4628-1, defect rating", external: true },
      { href: "https://www.api.org/products-and-services/standards", label: "API 570 and 510, rate method", external: true },
    ],
  },
];

const WORD = "anode";

/** The site footer: link columns, the rules and model versions in force, and the wordmark running off the page. */
export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-surface">
      {/* A current runs along the top edge, like the pulse on a measured outline. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-[-1px] h-px overflow-hidden">
        <span className="ds-current absolute top-0 left-0 block h-px w-[30vw] bg-[linear-gradient(90deg,transparent,var(--ink),transparent)]" />
      </div>

      <div className="mx-auto grid max-w-[1240px] gap-12 px-4 pt-20 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)] md:px-12 md:pt-28">
        <Reveal className="flex flex-col items-start gap-6">
          <p className="m-0 max-w-[420px] text-balance text-headline font-medium text-ink">Screening for coated steel. Every report is signed by a person.</p>
          <span className="md:hidden">
            <ThemeToggle />
          </span>
        </Reveal>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {COLUMNS.map((c, i) => (
            <Reveal key={c.title} index={i} className="flex flex-col gap-4">
              <h2 className="m-0 text-body text-ink">{c.title}</h2>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {c.links.map((l) => (
                  <li key={l.href}>
                    {l.external ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className="ds-underline relative text-body text-muted no-underline hover:text-ink">
                        {l.label}
                        <span aria-hidden="true"> ↗</span>
                      </a>
                    ) : (
                      <Link href={l.href} className="ds-underline relative text-body text-muted no-underline hover:text-ink">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </nav>
      </div>

      <div className="mx-auto mt-20 flex max-w-[1240px] flex-col gap-3 border-t border-line px-4 py-6 font-mono text-readout text-muted md:flex-row md:items-center md:justify-between md:px-12">
        <span>
          Rules {GRADING_RULES_VERSION} / {STANDARD.code}:{STANDARD.edition} / {BASELINE.modelName} {BASELINE.modelVersion}
        </span>
        <span>Screening only. Not a fitness-for-service assessment.</span>
      </div>

      {/* The wordmark, larger than the page, cut by the bottom edge. */}
      <Reveal letters aria-hidden="true" className="pointer-events-none -mb-[0.24em] block px-2 text-center text-[31vw] leading-[0.8] font-bold tracking-[-0.07em] whitespace-nowrap text-ink select-none">
        {WORD.split("").map((ch, i) => (
          <span key={i} style={{ ["--i" as string]: i }}>
            {ch}
          </span>
        ))}
      </Reveal>
    </footer>
  );
}
