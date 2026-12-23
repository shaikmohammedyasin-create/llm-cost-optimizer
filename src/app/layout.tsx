import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Squeeze — LLM Cost Optimizer",
  description: "Deterministic LLM cost calculator. Find where your LLM spend is leaking and how much you can save with real levers.",
  openGraph: {
    title: "Squeeze — LLM Cost Optimizer",
    description: "Deterministic LLM cost calculator. Baseline vs optimized spend with real, sourced pricing levers.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Squeeze — LLM Cost Optimizer",
    description: "Deterministic LLM cost calculator. Find where your LLM spend is leaking.",
  },
};

// Explicit prop type (instead of the generated global LayoutProps) so
// `tsc --noEmit` passes in CI before any Next build has written .next/types.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}