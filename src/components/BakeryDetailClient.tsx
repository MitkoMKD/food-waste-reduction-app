"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Phone,
  Star,
  Percent,
  Send,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import type {
  BusinessSummaryDTO,
  PackageDTO,
  RatingDTO,
} from "@/domain/entities";
import { PackageCard } from "./PackageCard";
import { ReserveModal } from "./ReserveModal";
import { useAuth } from "./AuthProvider";

interface BakeryDetailClientProps {
  initialBusiness: BusinessSummaryDTO;
  initialPackages: PackageDTO[];
  initialRatings: RatingDTO[];
}

export function BakeryDetailClient({
  initialBusiness,
  initialPackages,
  initialRatings,
}: BakeryDetailClientProps) {
  const { user, openAuthModal } = useAuth();
  const [business, setBusiness] = useState(initialBusiness);
  const [packages, setPackages] = useState(initialPackages);
  const [ratings, setRatings] = useState(initialRatings);
  const [selectedPackage, setSelectedPackage] = useState<PackageDTO | null>(
    null
  );

  // Rating form state
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingMsg, setRatingMsg] = useState<string | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);

  async function refreshBusinessData() {
    const res = await fetch(`/api/businesses/${business.id}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setBusiness(data.business);
      setPackages(data.packages);
      setRatings(data.ratings);
    }
  }

  async function handleSubmitRating(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", "Customer");
      return;
    }
    setSubmittingRating(true);
    setRatingError(null);
    setRatingMsg(null);

    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: business.id,
          stars,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRatingError(data.error || "Could not submit review");
        return;
      }
      setComment("");
      setStars(5);
      setRatingMsg("Thank you! Your review has been published.");
      await refreshBusinessData();
    } catch {
      setRatingError("Network error submitting rating");
    } finally {
      setSubmittingRating(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/bakeries"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] transition hover:text-[#1B4332]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all bakeries
      </Link>

      {/* Bakery Hero Header */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-[#E8E3DA] bg-white shadow-xs">
        <div className="grid lg:grid-cols-12">
          <div className="relative h-60 lg:col-span-5 lg:h-auto">
            <img
              src={business.imageUrl || "/images/pkg-bread.jpg"}
              alt={business.name}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#D8F3DC] px-3 py-1 text-xs font-semibold text-[#1B4332]">
                {business.status} Partner
              </span>
              <span className="rounded-full bg-[#FAF8F5] px-3 py-1 text-xs font-medium text-[#57534E]">
                {business.city}
              </span>
              {business.averageRating > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#92400E] tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                  {business.averageRating.toFixed(1)} ({business.ratingsCount}{" "}
                  reviews)
                </span>
              )}
            </div>

            <h1 className="mt-3 font-display text-3xl font-bold text-[#1C1917] sm:text-4xl">
              {business.name}
            </h1>
            {business.description && (
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                {business.description}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#E8E3DA] pt-5 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2.5 text-[#1C1917]">
                <MapPin className="h-4 w-4 text-[#1B4332]" />
                <span>
                  {business.address}, {business.city}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-[#1C1917]">
                <Clock className="h-4 w-4 text-[#D97706]" />
                <span>Hours: {business.workingHours}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#1C1917]">
                <Phone className="h-4 w-4 text-[#57534E]" />
                <span>{business.contact}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#57534E]">
                <Percent className="h-4 w-4 text-[#1B4332]" />
                <span>Platform fee: {business.commissionRate}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Packages Section */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#1C1917]">
            Surplus Bags from {business.name}
          </h2>
          <span className="text-xs font-semibold text-[#57534E]">
            {packages.filter((p) => p.status === "Available" && p.quantity > 0).length}{" "}
            available right now
          </span>
        </div>

        {packages.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#E8E3DA] bg-white p-8 text-center text-sm text-[#57534E]">
            No surplus bags listed by this bakery right now. Check back closer
            to closing time!
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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

      {/* Reviews & Ratings Section */}
      <section className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="font-display text-2xl font-bold text-[#1C1917]">
            Community Reviews ({ratings.length})
          </h2>

          {ratings.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-[#E8E3DA] bg-white p-6 text-sm text-[#57534E]">
              Be the first to review {business.name}!
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              {ratings.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl border border-[#E8E3DA] bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {r.userName}
                    </p>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${
                            n <= r.stars
                              ? "fill-[#D97706] text-[#D97706]"
                              : "text-[#E8E3DA]"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {r.comment && (
                    <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                      {r.comment}
                    </p>
                  )}
                  <p className="mt-2 text-[11px] text-[#57534E]/80">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Leave a Rating Card */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-[#E8E3DA] bg-white p-6 shadow-xs">
            <h3 className="font-display text-xl font-bold text-[#1C1917]">
              Rate Your Pickup Experience
            </h3>
            <p className="mt-1 text-xs text-[#57534E]">
              Share how fresh your surprise bag was to help neighbors discover
              great bakeries.
            </p>

            <form onSubmit={handleSubmitRating} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#57534E]">
                  Your Star Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setStars(n)}
                      className="rounded-lg p-1 transition hover:scale-110"
                      aria-label={`${n} stars`}
                    >
                      <Star
                        className={`h-7 w-7 ${
                          n <= stars
                            ? "fill-[#D97706] text-[#D97706]"
                            : "text-[#E8E3DA]"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-bold text-[#1C1917] tabular-nums">
                    {stars}.0 / 5.0
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                  Comment
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Warm loaves, generous pastries, quick pickup..."
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] p-3 text-sm outline-none transition focus:border-[#1B4332] focus:bg-white"
                />
              </div>

              {ratingError && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {ratingError}
                </p>
              )}
              {ratingMsg && (
                <p className="inline-flex items-center gap-1.5 rounded-xl bg-[#D8F3DC] px-3 py-2 text-xs font-medium text-[#1B4332]">
                  <CheckCircle2 className="h-4 w-4" />
                  {ratingMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingRating}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white transition hover:bg-[#2D6A4F] disabled:opacity-60"
              >
                {submittingRating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{user ? "Submit Review" : "Sign In to Leave a Review"}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      <ReserveModal
        pkg={selectedPackage}
        onClose={() => setSelectedPackage(null)}
        onOrderCreated={() => {
          refreshBusinessData();
        }}
      />
    </div>
  );
}
