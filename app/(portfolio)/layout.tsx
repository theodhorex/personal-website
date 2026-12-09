import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { profile } from "@/components/portfolio/content";
import "lenis/dist/lenis.css";
import "@/components/portfolio/motion/style.css";
import "@/components/portfolio/motion/stage.css";
import "@/components/portfolio/motion/paper.css";
import "@/components/portfolio/motion/journey.css";
import "@/components/portfolio/motion/ui.css";
import "./portfolio.css";

const title = `Theo (Theodhore Riyanto) — ${profile.role}`;

export const metadata: Metadata = {
  title,
  description: profile.description,
  authors: [{ name: profile.fullName }],
  openGraph: { title, description: profile.description, type: "website" },
  icons: { icon: "/theo/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#beddf1" };

export default function PortfolioLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light" className="no-stage" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
