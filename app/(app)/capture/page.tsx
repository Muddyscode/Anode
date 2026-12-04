import type { Metadata } from "next";
import { Suspense } from "react";
import { CaptureFlow } from "./CaptureFlow";

export const metadata: Metadata = { title: "New inspection" };
export default function Page() {
  return (
    <Suspense>
      <CaptureFlow />
    </Suspense>
  );
}
