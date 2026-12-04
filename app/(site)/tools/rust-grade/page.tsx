import type { Metadata } from "next";
import { RustGrade } from "@/components/tools/RustGrade";

export const metadata: Metadata = { title: "Rust grade explorer", description: "Percent of area rusted to ISO 4628-3 Ri and Anode severity, interactively." };

export default function Page() {
  return <RustGrade />;
}
