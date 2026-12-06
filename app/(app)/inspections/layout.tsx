import type { Metadata } from "next";

// A static title for this client-rendered route, so the document always has one, even mid-navigation.
export const metadata: Metadata = { title: "Inspections" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
