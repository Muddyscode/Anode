import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-clip bg-ground">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
