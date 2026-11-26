"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Star,
  Phone,
  ShoppingBag,
  ArrowRight,
  Store,
} from "lucide-react";
import {
  SUPPORTED_CITIES,
  type BusinessSummaryDTO,
} from "@/domain/entities";

interface BakeriesClientProps {
  readonly initialBusinesses: readonly BusinessSummaryDTO[];
}

export function BakeriesClient({ initialBusinesses }: Readonly<BakeriesClientProps>) {
  const [city, setCity] = useState("All");

  const filtered = initialBusinesses.filter((b) =>
    city === "All" ? true : b.city.toLowerCase() === city.toLowerCase()
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D8F3DC] px-3 py-1 text-xs font-semibold text-[#1B4332]">
            <Store className="h-3.5 w-3.5" />
            Partner Bakeries &amp; Patisseries
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#1C1917] sm:text-4xl">
            Neighborhood Bakeries Fighting Waste
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#57534E]">
            Browse verified partner bakeries, check daily working hours, read
            community reviews, and reserve evening surplus bags directly.
          </p>
        </div>

        <Link
          href="/business"
          className="inline-flex items-center gap-2 rounded-full bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#2D6A4F]"
        >
          <span>Register Your Bakery</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* City Filter Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {["All", ...SUPPORTED_CITIES].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCity(c)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              city === c
                ? "bg-[#1B4332] text-white shadow-xs"
                : "border border-[#E8E3DA] bg-white text-[#57534E] hover:border-[#1B4332]/40 hover:text-[#1C1917]"
            }`}
          >
            {c === "All" ? `All Cities (${initialBusinesses.length})` : c}
          </button>
        ))}
      </div>

      {/* Bakeries Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((biz) => (
          <Link
            key={biz.id}
            href={`/bakeries/${biz.id}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E3DA] bg-white shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#1B4332]/35 hover:shadow-md"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F3EFE8]">
              <img
                src={biz.imageUrl || "/images/pkg-bread.jpg"}
                alt={biz.name}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#1B4332] shadow-xs">
                {biz.city}
              </div>
              <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs tabular-nums">
                <Star className="h-3.5 w-3.5 fill-[#FBBF24] text-[#FBBF24]" />
                <span>
                  {biz.averageRating > 0
                    ? `${biz.averageRating.toFixed(1)} (${biz.ratingsCount})`
                    : "New"}
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#1C1917] group-hover:text-[#1B4332]">
                  {biz.name}
                </h2>
                <span className="shrink-0 rounded-full bg-[#D8F3DC] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                  {biz.status}
                </span>
              </div>

              {biz.description && (
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
                  {biz.description}
                </p>
              )}

              <div className="mt-4 space-y-1.5 text-xs text-[#57534E]">
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" />
                  <span className="truncate">{biz.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                  <span>Open {biz.workingHours}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#57534E]" />
                  <span>{biz.contact}</span>
                </p>
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-[#E8E3DA] pt-4 mt-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B4332]">
                  <ShoppingBag className="h-4 w-4" />
                  {biz.activePackagesCount} active{" "}
                  {biz.activePackagesCount === 1 ? "bag" : "bags"}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#D97706] group-hover:translate-x-0.5 transition-transform">
                  View Bakery <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
