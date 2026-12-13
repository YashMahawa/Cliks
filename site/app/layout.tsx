import type { Metadata } from "next";
import localFont from "next/font/local";
import { AcousticProvider } from "../components/AcousticProvider";
import "./styles.css";

// Fonts ship with the repo (SIL OFL 1.1, see ./fonts/NOTICE.md) so builds never
// depend on a live Google Fonts download, which kept breaking CI.
const display = localFont({
  variable: "--font-display",
  src: "./fonts/host-grotesk-latin-wght-normal.woff2",
  weight: "300 800",
  style: "normal",
});

const serif = localFont({
  variable: "--font-serif-face",
  src: [
    { path: "./fonts/instrument-serif-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/instrument-serif-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
});

const mono = localFont({
  variable: "--font-mono-face",
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800",
  style: "normal",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "Cliks · ambient coworking for remote teams",
  description:
    "A free, open-source terminal app that plays your remote team's typing as soft, spatial desk sound. It sends that someone typed, never what.",
  icons: { icon: "/images/cliks-keycap.png" },
  openGraph: {
    title: "Cliks · ambient coworking for remote teams",
    description:
      "Hear your team typing in the next room. Free, open source, and it never sends a single key.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: browser extensions (Dark Reader, etc.) inject
    // attributes on <html>/<body> before React hydrates. That is not app state.
    <html lang="en" className={`${display.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="min-h-[100dvh] bg-page text-fg antialiased" suppressHydrationWarning>
        <AcousticProvider>{children}</AcousticProvider>
      </body>
    </html>
  );
}
