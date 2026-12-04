import type { Metadata } from "next";
import { RemainingLife } from "@/components/tools/RemainingLife";

export const metadata: Metadata = { title: "Remaining life", description: "Corrosion rate, remaining life and next inspection date from wall-thickness readings." };

export default function Page() {
  return <RemainingLife />;
}
