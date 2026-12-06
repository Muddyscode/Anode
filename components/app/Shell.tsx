"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AppHeader, BottomBar } from "@/components/ds";
import { useStore } from "@/lib/store/StoreProvider";
import { waitingForSignoff } from "@/lib/store/model";
import { SearchTrigger, useCommandMenu } from "@/components/site/CommandMenu";
import { ToolsMenu } from "@/components/site/NavMenus";
import { WinLink } from "@/components/site/WinLink";
import { ASSET_TYPE } from "@/lib/labels";

export function initialsOf(name: string | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AN";
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : (parts[0]?.[1] ?? ""))).toUpperCase();
}

export function Shell({
  breadcrumb,
  current,
  children,
}: {
  breadcrumb: string[];
  current?: "assets" | "inspections" | "reports" | "capture";
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { state, saveStatus, ready } = useStore();
  const bottom = current === "inspections" ? "assets" : current;
  const { setExtra } = useCommandMenu();
  useEffect(() => {
    setExtra(
      state.assets.map((a) => ({
        id: `asset:${a.id}`,
        label: a.name,
        icon: "asset" as const,
        kind: "asset" as const,
        href: `/assets/${a.id}`,
        hint: [ASSET_TYPE[a.assetType], a.location].filter(Boolean).join(" · "),
        keywords: state.points.filter((p) => p.assetId === a.id).map((p) => p.label).join(" "),
      })),
    );
    return () => setExtra([]);
  }, [state.assets, state.points, setExtra]);
  return (
    <div className="flex min-h-dvh flex-col bg-ground">
      <div className="sticky top-0 z-20">
        <AppHeader
          breadcrumb={breadcrumb}
          saveStatus={saveStatus}
          initials={initialsOf(state.profile?.name)}
          {...(current && current !== "capture" ? { current } : {})}
          homeHref="/assets"
          onNewInspection={() => router.push("/capture")}
          onAccount={() => router.push("/settings")}
          search={<SearchTrigger />}
          menu={<ToolsMenu compact />}
          action={<WinLink href="/capture" label="New inspection" win="Grade one now" size="sm" />}
        />
      </div>
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-8 px-4 pt-6 pb-32 md:px-12 md:pt-10 md:pb-16">
        {ready ? (
          <div key={pathname} className="ds-enter flex flex-1 flex-col gap-8">
            {children}
          </div>
        ) : (
          <p className="m-0 font-mono text-label text-muted uppercase">Opening the inspection log</p>
        )}
      </main>
      <div className="fixed inset-x-0 bottom-0 z-20">
        <BottomBar {...(bottom ? { current: bottom } : {})} reportsCount={waitingForSignoff(state)} />
      </div>
    </div>
  );
}
