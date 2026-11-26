"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  Clock,
  Leaf,
  Store,
  Sparkles,
  SlidersHorizontal,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import {
  PACKAGE_CATEGORIES,
  SUPPORTED_CITIES,
  type PackageDTO,
} from "@/domain/entities";
import { PackageCard } from "./PackageCard";
import { ReserveModal } from "./ReserveModal";
import { useLocalization } from "./LocalizationProvider";

interface PlatformStats {
  totalBagsRescued: number;
  co2SavedKg: number;
  activeBakeries: number;
  activeBagsAvailable: number;
}

interface MarketplaceClientProps {
  initialPackages: PackageDTO[];
  initialStats: PlatformStats;
}

export function MarketplaceClient({
  initialPackages,
  initialStats,
}: MarketplaceClientProps) {
  const [packages, setPackages] = useState<PackageDTO[]>(initialPackages);
  const [stats, setStats] = useState<PlatformStats>(initialStats);
  const [city, setCity] = useState("All");
  const [category, setCategory] = useState("All");
  const [time, setTime] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<PackageDTO | null>(
    null
  );
  const { t } = useLocalization();

  const fetchFilteredPackages = useCallback(
    async (params: {
      city: string;
      category: string;
      time: string;
      search: string;
    }) => {
      setLoading(true);
      try {
        const query = new URLSearchParams();
        if (params.city !== "All") query.set("city", params.city);
        if (params.category !== "All") query.set("category", params.category);
        if (params.time !== "All") query.set("time", params.time);
        if (params.search.trim()) query.set("search", params.search.trim());

        const res = await fetch(`/api/packages?${query.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setPackages(data.packages ?? []);
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const refreshStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      if (res.ok) {
        setStats(await res.json());
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFilteredPackages({ city, category, time, search });
    }, 180);
    return () => clearTimeout(timer);
  }, [city, category, time, search, fetchFilteredPackages]);

  const hasActiveFilters =
    city !== "All" ||
    category !== "All" ||
    time !== "All" ||
    search.trim().length > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
      {/* Compact Warm Editorial Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E8E3DA] bg-[#1B4332] text-white shadow-lg">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="relative z-10 p-7 sm:p-10 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#D8F3DC] backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#FBBF24]" />
              <span>{t("heroEyebrow")}</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              {t("heroTitle")}
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#D8F3DC]/90 sm:text-base">
              {t("heroDescription")}
            </p>

            {/* Impact KPI Strip */}
            <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-lg">
              <div className="rounded-2xl bg-white/10 px-3.5 py-3 backdrop-blur-xs">
                <p className="text-xl font-bold text-white tabular-nums sm:text-2xl">
                  {stats.activeBagsAvailable}
                </p>
                <p className="text-[11px] text-[#D8F3DC]/85">
                  {t("bagsLive")}
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 px-3.5 py-3 backdrop-blur-xs">
                <p className="text-xl font-bold text-[#FBBF24] tabular-nums sm:text-2xl">
                  {stats.co2SavedKg} kg
                </p>
                <p className="text-[11px] text-[#D8F3DC]/85">{t("co2Avoided")}</p>
              </div>
              <div className="rounded-2xl bg-white/10 px-3.5 py-3 backdrop-blur-xs">
                <p className="text-xl font-bold text-white tabular-nums sm:text-2xl">
                  {stats.activeBakeries}
                </p>
                <p className="text-[11px] text-[#D8F3DC]/85">{t("localBakeries")}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#marketplace"
                className="inline-flex items-center gap-2 rounded-full bg-[#D97706] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B45309]"
              >
                <span>{t("exploreSurplus")}</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/business"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Store className="h-4 w-4" />
                <span>{t("forBakeries")}</span>
              </Link>
            </div>
          </div>

          <div className="relative hidden h-full min-h-[340px] lg:col-span-5 lg:block">
            <img
              src="/images/hero-bakery.jpg"
              alt="Fresh artisan bakery sourdough loaves and golden croissants"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1B4332] via-[#1B4332]/25 to-transparent" />
            <div className="absolute bottom-5 right-5 rounded-2xl border border-white/20 bg-black/55 px-4 py-3 text-xs text-white backdrop-blur-md">
              <div className="flex items-center gap-2 font-semibold">
                <Leaf className="h-4 w-4 text-[#86EFAC]" />
                <span>{stats.totalBagsRescued} bags rescued so far</span>
              </div>
              <p className="mt-0.5 text-[11px] text-white/80">
                1 rescued bakery bag ≈ 2.5 kg CO₂e saved
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section id="marketplace" className="mt-8 scroll-mt-20">
        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-4 shadow-xs">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search input */}
            <div className="relative flex-1 lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57534E]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] py-2.5 pl-10 pr-4 text-sm text-[#1C1917] outline-none transition focus:border-[#1B4332] focus:bg-white"
              />
            </div>

            {/* Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* City Filter */}
              <div className="relative flex items-center">
                <MapPin className="pointer-events-none absolute left-3 h-4 w-4 text-[#1B4332]" />
                <select
                  aria-label="Filter by city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] py-2.5 pl-9 pr-8 text-sm font-medium text-[#1C1917] outline-none transition focus:border-[#1B4332] focus:bg-white"
                >
                  <option value="All">{t("allCities")}</option>
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pickup Window Filter */}
              <div className="relative flex items-center">
                <Clock className="pointer-events-none absolute left-3 h-4 w-4 text-[#D97706]" />
                <select
                  aria-label="Filter by pickup window"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] py-2.5 pl-9 pr-8 text-sm font-medium text-[#1C1917] outline-none transition focus:border-[#1B4332] focus:bg-white"
                >
                  <option value="All">{t("anyPickup")}</option>
                  <option value="evening">{t("eveningPickup")}</option>
                  <option value="late">{t("latePickup")}</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setCity("All");
                    setCategory("All");
                    setTime("All");
                    setSearch("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E3DA] px-3 py-2.5 text-xs font-semibold text-[#57534E] transition hover:bg-[#FAF8F5] hover:text-[#1C1917]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t("reset")}
                </button>
              )}
            </div>
          </div>

          {/* Category Pills Row */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E3DA]/80 pt-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#57534E]">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {t("category")}
              </span>
              {["All", ...PACKAGE_CATEGORIES].map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#1B4332] text-white shadow-xs"
                        : "bg-[#FAF8F5] text-[#57534E] hover:bg-[#E8E3DA]/70 hover:text-[#1C1917]"
                    }`}
                  >
                    {cat === "All" ? t("allCategories") : cat}
                  </button>
                );
              })}
            </div>

            <p className="text-xs font-medium text-[#57534E] tabular-nums">
              {loading
                ? "Updating..."
                : `Showing ${packages.length} active surprise ${
                    packages.length === 1 ? "bag" : "bags"
                  }`}
            </p>
          </div>
        </div>

        {/* Packages Grid */}
        {packages.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-[#E8E3DA] bg-white p-12 text-center">
            <Leaf className="mx-auto h-10 w-10 text-[#1B4332]/40" />
            <h3 className="mt-3 font-display text-xl font-semibold text-[#1C1917]">
              No surplus bags match these filters
            </h3>
            <p className="mt-1 text-sm text-[#57534E]">
              Try selecting a different city, category, or pickup window.
            </p>
            <button
              type="button"
              onClick={() => {
                setCity("All");
                setCategory("All");
                setTime("All");
                setSearch("");
              }}
              className="mt-4 rounded-full bg-[#1B4332] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2D6A4F]"
            >
              Show All Active Bags
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <PackageCard
                key={pkg.id}
                pkg={pkg}
                onReserve={(chosen) => setSelectedPackage(chosen)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Reserve & Checkout Modal */}
      <ReserveModal
        pkg={selectedPackage}
        onClose={() => setSelectedPackage(null)}
        onOrderCreated={() => {
          fetchFilteredPackages({ city, category, time, search });
          refreshStats();
        }}
      />
    </div>
  );
}
