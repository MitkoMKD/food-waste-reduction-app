"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Croissant,
  Store,
  ShoppingBag,
  Code2,
  ChefHat,
  LogOut,
  User as UserIcon,
  Leaf,
  ChevronDown,
  Languages,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { useLocalization, type Locale } from "./LocalizationProvider";

export function Navbar() {
  const pathname = usePathname();
  const { user, business, impact, loading, openAuthModal, quickDemoLogin, logout } =
    useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { locale, setLocale, t } = useLocalization();

  const navItems = [
    { href: "/", label: t("exploreBags"), icon: Croissant },
    { href: "/bakeries", label: t("bakeries"), icon: Store },
    { href: "/orders", label: t("myOrders"), icon: ShoppingBag },
    { href: "/business", label: t("bakeryStudio"), icon: ChefHat },
    { href: "/api-docs", label: t("apiDocs"), icon: Code2 },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E3DA] bg-[#FAF8F5]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B4332] text-[#FAF8F5] shadow-sm transition-transform group-hover:scale-105">
            <Leaf className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-xl font-bold leading-none tracking-tight text-[#1B4332]">
              CrumbSave
            </span>
            <span className="text-[10px] font-medium tracking-wide text-[#57534E]">
              RESCUE FRESH BAKERY
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#1B4332] text-white shadow-sm"
                    : "text-[#57534E] hover:bg-[#1B4332]/8 hover:text-[#1B4332]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          <label className="relative flex h-9 items-center rounded-full border border-[#E8E3DA] bg-white text-xs font-semibold text-[#1C1917] shadow-xs">
            <Languages className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#1B4332]" />
            <select
              value={locale}
              onChange={(event) => setLocale(event.target.value as Locale)}
              aria-label="Language"
              className="h-full cursor-pointer rounded-full bg-transparent pl-7 pr-7 outline-none"
            >
              <option value="en">English</option>
              <option value="mk">Македонски</option>
              <option value="sq">Shqip</option>
            </select>
          </label>
          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-full bg-[#E8E3DA]" />
          ) : user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-full border border-[#E8E3DA] bg-white py-1.5 pl-2.5 pr-3 text-sm font-medium text-[#1C1917] shadow-xs transition hover:border-[#1B4332]/40"
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white ${
                    user.role === "Business" ? "bg-[#D97706]" : "bg-[#1B4332]"
                  }`}
                >
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[110px] truncate">{user.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    user.role === "Business"
                      ? "bg-[#FEF3C7] text-[#B45309]"
                      : "bg-[#D8F3DC] text-[#1B4332]"
                  }`}
                >
                  {user.role}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#57534E]" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-20 mt-2 w-72 rounded-2xl border border-[#E8E3DA] bg-white p-3 shadow-xl">
                    <div className="border-b border-[#E8E3DA] pb-3">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {user.name}
                      </p>
                      <p className="text-xs text-[#57534E]">{user.email}</p>
                      {business && (
                        <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-2 py-0.5 text-xs font-medium text-[#B45309]">
                          <Store className="h-3 w-3" />
                          {business.name}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-b border-[#E8E3DA] py-3">
                      <div className="rounded-xl bg-[#FAF8F5] p-2.5 text-center">
                        <p className="text-lg font-bold text-[#1B4332] tabular-nums">
                          {impact.bagsRescued}
                        </p>
                        <p className="text-[11px] text-[#57534E]">{t("bagsRescued")}</p>
                      </div>
                      <div className="rounded-xl bg-[#FAF8F5] p-2.5 text-center">
                        <p className="text-lg font-bold text-[#1B4332] tabular-nums">
                          {impact.co2SavedKg} kg
                        </p>
                        <p className="text-[11px] text-[#57534E]">{t("co2Avoided")}</p>
                      </div>
                    </div>

                    <div className="mt-3 border-b border-[#E8E3DA] pb-3">
                      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#57534E]">
                        Language
                      </label>
                      <select
                        value={locale}
                        onChange={(event) => setLocale(event.target.value as Locale)}
                        aria-label="Language"
                        className="h-9 w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#1C1917] outline-none"
                      >
                        <option value="en">English</option>
                        <option value="mk">Македонски</option>
                        <option value="sq">Shqip</option>
                      </select>
                    </div>

                    <div className="mt-2 space-y-1">
                      <button
                        type="button"
                        onClick={async () => {
                          setMenuOpen(false);
                          await quickDemoLogin(
                            user.role === "Customer" ? "Business" : "Customer"
                          );
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#1B4332] transition hover:bg-[#FAF8F5]"
                      >
                        <UserIcon className="h-3.5 w-3.5" />
                        <span>
                          Switch to Demo{" "}
                          {user.role === "Customer" ? "Bakery Owner" : "Customer"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setMenuOpen(false);
                          await logout();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-red-700 transition hover:bg-red-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{t("signOut")}</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => openAuthModal("login", "Customer")}
                className="rounded-full px-4 py-2 text-sm font-medium text-[#1C1917] transition hover:bg-[#E8E3DA]/60"
              >
                {t("signIn")}
              </button>
              <button
                type="button"
                onClick={() => openAuthModal("register", "Customer")}
                className="rounded-full bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2D6A4F]"
              >
                {t("joinFree")}
              </button>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E3DA] bg-white text-[#1C1917] md:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#E8E3DA] bg-white px-4 py-4 md:hidden">
          <select
            value={locale}
            onChange={(event) => setLocale(event.target.value as Locale)}
            aria-label="Language"
            className="mb-3 h-9 w-full rounded-xl border border-[#E8E3DA] bg-white px-3 text-xs font-semibold text-[#1C1917]"
          >
            <option value="en">English</option>
            <option value="mk">Македонски</option>
            <option value="sq">Shqip</option>
          </select>
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-[#1B4332] text-white"
                      : "text-[#1C1917] hover:bg-[#FAF8F5]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
          <div className="mt-4 border-t border-[#E8E3DA] pt-4">
            {user ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#1C1917]">
                    {user.name}
                  </p>
                  <p className="text-xs text-[#57534E]">
                    {user.role} • {impact.bagsRescued} bags rescued
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    setMobileOpen(false);
                    await logout();
                  }}
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700"
                >
                  {t("signOut")}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal("login", "Customer");
                  }}
                  className="rounded-xl border border-[#E8E3DA] py-2.5 text-sm font-medium text-[#1C1917]"
                >
                  {t("signIn")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal("register", "Customer");
                  }}
                  className="rounded-xl bg-[#1B4332] py-2.5 text-sm font-semibold text-white"
                >
                  {t("joinFree")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
