import type { Metadata } from "next";
import { Host_Grotesk, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { AcousticProvider } from "../components/AcousticProvider";
import "./styles.css";

const display = Host_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const serif = Instrument_Serif({
  variable: "--font-serif-face",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono-face",
  subsets: ["latin"],
  weight: ["400", "500"],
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
