import type { Metadata } from "next";
import { Galvanic } from "@/components/tools/Galvanic";

export const metadata: Metadata = { title: "Galvanic couple check", description: "Which metal corrodes in a dissimilar-metal joint in seawater, and how badly." };

export default function Page() {
  return <Galvanic />;
}
