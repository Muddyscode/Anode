import type { Metadata } from "next";
import { AssetsView } from "./AssetsView";

export const metadata: Metadata = { title: "Assets" };
export default function Page() {
  return <AssetsView />;
}
