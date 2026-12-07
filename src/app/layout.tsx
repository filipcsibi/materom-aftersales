import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// LEPAS Sans RO: the brand font (Source Han Sans CN) with ș, ț, Ș, Ț added. From lepas-agents/creative/brand/fonturi.
const lepasSans = localFont({
  variable: "--font-lepas",
  display: "swap",
  src: [
    { path: "./fonts/LEPASSansRO-Light.ttf", weight: "300", style: "normal" },
    { path: "./fonts/LEPASSansRO-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/LEPASSansRO-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/LEPASSansRO-Bold.ttf", weight: "700", style: "normal" },
  ],
});

export const metadata: Metadata = {
  title: "LEPAS Aftersales",
  description: "Portal aftersales pentru dealerii LEPAS",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className={`${lepasSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
