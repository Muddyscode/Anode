// Page-level compositions of Galvanic Steel tokens: labels, panels, form fields and tags.
// No new colours, radii or type styles; fields follow the AppHeader search field.

import Link from "next/link";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { SEVERITY, type Severity } from "@/components/ds";

export function Label({ children, as: Tag = "div", className = "" }: { children: ReactNode; as?: "div" | "span" | "h2" | "h3" | "dt"; className?: string }) {
  return <Tag className={`m-0 font-mono text-label text-muted uppercase ${className}`}>{children}</Tag>;
}

/** Page-level prose: 18px. The 15px body style stays for dense UI. */
export const LEAD = "text-[18px] leading-[28px]";

export function PageHead({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex max-w-[720px] flex-col gap-3">
        <h1 className="m-0 text-[34px] leading-[38px] font-bold tracking-[-0.035em] text-ink md:text-[48px] md:leading-[52px]">{title}</h1>
        {lead && <p className={`m-0 ${LEAD} text-muted`}>{lead}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}

export function Panel({ children, className = "", grain = false }: { children: ReactNode; className?: string; grain?: boolean }) {
  return <div className={`rounded-md border border-line ${grain ? "ds-grain" : "bg-surface"} ${className}`}>{children}</div>;
}

/** A section heading with a blueprint hairline to the right. */
export function Rule({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <div className="flex items-center gap-4">
      <h2 id={id} className="m-0 shrink-0 text-title tracking-[-0.02em] text-ink">
        {children}
      </h2>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
    </div>
  );
}

const field = "w-full rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-body text-ink placeholder:text-muted";

export function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="font-mono text-label text-muted uppercase">
        {label}
      </label>
      {children}
      {hint && <p className="m-0 text-[13px] leading-[18px] text-muted">{hint}</p>}
    </div>
  );
}

export const TextInput = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`h-12 ${field}`} />;
export const TextArea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={`py-3 ${field}`} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`h-12 ${field}`} />;

/** A row of choices; the chosen one is pressed (cobalt edge). */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-2 p-0 font-mono text-label text-muted uppercase">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`ds-press min-h-11 rounded-md px-4 text-[14px] leading-[18px] ${
                on ? "border-[1.5px] border-cobalt bg-surface font-semibold text-ink shadow-[inset_0_0_0_1px_var(--cobalt)]" : "border-[1.5px] border-line-strong bg-transparent text-ink"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function YesNo({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <Choice
      label={label}
      value={value === null ? null : value ? "yes" : "no"}
      options={[
        { value: "yes", label: "Yes" },
        { value: "no", label: "No" },
      ]}
      onChange={(v) => onChange(v === "yes")}
    />
  );
}

const linkLook = {
  primary: "bg-cobalt text-on-cobalt",
  secondary: "border-[1.5px] border-line-strong text-ink font-medium hover:border-ink",
} as const;

/** A link that looks like a Button (same size, radius, type and press). */
export function LinkButton({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: keyof typeof linkLook }) {
  return (
    <Link href={href} className={`ds-press inline-flex h-12 items-center rounded-md px-[22px] font-sans text-button whitespace-nowrap no-underline ${linkLook[variant]}`}>
      {children}
    </Link>
  );
}

/** Compact severity for lists: a band in the severity colour, then the printed code and name. */
export function SeverityTag({ severity }: { severity: Severity }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-label text-ink uppercase">
      <span aria-hidden="true" className="h-4 w-[6px] rounded-sm" style={{ background: SEVERITY[severity].fill }} />
      {severity} {SEVERITY[severity].name}
    </span>
  );
}

export function StatusTag({ children, attention = false }: { children: ReactNode; attention?: boolean }) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-sm border px-2 font-mono text-[10px] tracking-[0.1em] uppercase ${
        attention ? "border-line-strong text-ink" : "border-line text-muted"
      }`}
    >
      {children}
    </span>
  );
}

export function Readout({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="font-mono text-label text-muted uppercase">{label}</dt>
      <dd className="m-0 font-mono text-readout text-ink">{value}</dd>
    </div>
  );
}

export function ErrorLine({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="m-0 text-body text-danger-text">
      {children}
    </p>
  );
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).toUpperCase();
export const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
