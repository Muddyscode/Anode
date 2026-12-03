import { StoreProvider } from "@/lib/store/StoreProvider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <StoreProvider>{children}</StoreProvider>;
}
