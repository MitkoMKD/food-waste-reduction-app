import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { LocalizationProvider } from "@/components/LocalizationProvider";
import { Navbar } from "@/components/Navbar";
import { AuthModal } from "@/components/AuthModal";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CrumbSave — Rescue Fresh Surplus Bakery Bags & Reduce Food Waste",
  description:
    "Discover discounted surplus bread, flaky pastries, and patisserie boxes from neighborhood bakeries before closing. Reserve online, pick up fresh, and fight food waste.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body className="min-h-screen bg-[#FAF8F5] text-[#1C1917] antialiased selection:bg-[#1B4332]/15 selection:text-[#1B4332]">
        <LocalizationProvider>
        <AuthProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="mt-16 border-t border-[#E8E3DA] bg-white/70">
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-[#57534E] sm:flex-row sm:px-6 lg:px-8">
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-semibold text-[#1B4332]">
                    CrumbSave
                  </span>
                  <span className="text-[#E8E3DA]">|</span>
                  <span>Surplus Bakery &amp; Food Waste Reduction Platform</span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span>PostgreSQL + Drizzle ORM</span>
                  <span>•</span>
                  <span>JWT Auth &amp; RBAC</span>
                  <span>•</span>
                  <span>Clean 4-Layer Architecture</span>
                </div>
              </div>
            </footer>
          </div>
          <AuthModal />
        </AuthProvider>
        </LocalizationProvider>
      </body>
    </html>
  );
}
