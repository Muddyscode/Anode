import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { CommandMenuProvider } from "@/components/site/CommandMenu";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Anode: corrosion inspection copilot", template: "%s | Anode" },
  description:
    "Photograph corroded coated steel. Anode outlines the rust, grades it on ISO 4628-3, ranks the likely mechanisms and drafts a report for an inspector to sign. Screening only.",
  icons: { icon: "/icon.svg" },
};

/** Applies the saved theme before first paint, so there is no flash. */
const THEME_SCRIPT = `try{var t=localStorage.getItem("anode-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <CommandMenuProvider>{children}</CommandMenuProvider>
      </body>
    </html>
  );
}
