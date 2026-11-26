"use client";

import React from "react";
import Link from "next/link";
import { Clock, MapPin, Star, ShoppingBag } from "lucide-react";
import type { PackageDTO } from "@/domain/entities";
import { useLocalization } from "./LocalizationProvider";

interface PackageCardProps {
  pkg: PackageDTO;
  onReserve: (pkg: PackageDTO) => void;
}

export function PackageCard({ pkg, onReserve }: PackageCardProps) {
  const isAvailable = pkg.status === "Available" && pkg.quantity > 0;
  const { t } = useLocalization();

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E3DA] bg-white shadow-[0_2px_12px_rgba(28,25,23,0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#1B4332]/30 hover:shadow-[0_12px_28px_rgba(27,67,50,0.08)]">
      {/* Photo Container */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3EFE8]">
        <img
          src={pkg.imageUrl || "/images/pkg-bread.jpg"}
          alt={pkg.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Subtle bottom scrim for readability */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent" />

        {/* Discount Badge */}
        <div className="absolute left-3 top-3 rounded-full bg-[#D97706] px-2.5 py-1 text-xs font-bold tracking-tight text-white shadow-sm tabular-nums">
          -{pkg.discountPercent}%
        </div>

        {/* Quantity Pill */}
        <div
          className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur-sm tabular-nums ${
            isAvailable
              ? pkg.quantity <= 2
                ? "bg-[#FEF3C7]/95 text-[#92400E]"
                : "bg-white/95 text-[#1B4332]"
              : "bg-stone-800/90 text-stone-200"
          }`}
        >
          {isAvailable ? `${pkg.quantity} ${t("left")}` : t("soldOut")}
        </div>

        {/* Category Badge */}
        <div className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
          {pkg.category}
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Bakery & Rating Row */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <Link
            href={`/bakeries/${pkg.businessId}`}
            className="truncate font-semibold text-[#1B4332] hover:underline"
          >
            {pkg.businessName}
          </Link>
          {pkg.businessRating > 0 && (
            <span className="flex shrink-0 items-center gap-1 font-semibold text-[#1C1917] tabular-nums">
              <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
              {pkg.businessRating.toFixed(1)}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-[#1C1917]">
          {pkg.title}
        </h3>

        {/* Description */}
        {pkg.description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
            {pkg.description}
          </p>
        )}

        {/* Pickup & City Chips */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F5] px-2.5 py-1 font-medium text-[#1C1917]">
            <Clock className="h-3.5 w-3.5 text-[#D97706]" />
            {pkg.pickupTime}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F5] px-2.5 py-1">
            <MapPin className="h-3.5 w-3.5 text-[#1B4332]" />
            {pkg.businessCity}
          </span>
        </div>

        {/* Footer Price & CTA */}
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-[#E8E3DA]/80 pt-4 mt-4">
          <div>
            <p className="text-xs text-[#57534E] line-through tabular-nums">
              €{pkg.price.toFixed(2)}
            </p>
            <p className="text-xl font-bold leading-none text-[#1B4332] tabular-nums">
              €{pkg.discountPrice.toFixed(2)}
            </p>
          </div>

          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => onReserve(pkg)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              isAvailable
                ? "bg-[#1B4332] text-white shadow-xs hover:bg-[#2D6A4F] active:scale-[0.98]"
                : "cursor-not-allowed bg-stone-200 text-stone-500"
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{isAvailable ? t("reserveBag") : t("soldOut")}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
