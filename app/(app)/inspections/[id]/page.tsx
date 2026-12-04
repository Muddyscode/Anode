import { Suspense } from "react";
import { InspectionView } from "./InspectionView";

export default function Page() {
  return (
    <Suspense>
      <InspectionView />
    </Suspense>
  );
}
