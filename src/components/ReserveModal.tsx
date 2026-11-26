"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  Clock,
  MapPin,
  CreditCard,
  Banknote,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Leaf,
  ArrowRight,
  Lock,
} from "lucide-react";
import type { OrderDTO, PackageDTO, PaymentMethod } from "@/domain/entities";
import { useAuth } from "./AuthProvider";

interface ReserveModalProps {
  pkg: PackageDTO | null;
  onClose: () => void;
  onOrderCreated: (order: OrderDTO) => void;
}

export function ReserveModal({
  pkg,
  onClose,
  onOrderCreated,
}: ReserveModalProps) {
  const { user, openAuthModal, quickDemoLogin, refreshSession } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderDTO | null>(null);

  if (!pkg) return null;

  const totalPrice = pkg.discountPrice * quantity;
  const totalSavings = (pkg.price - pkg.discountPrice) * quantity;

  async function handleConfirmReservation() {
    if (!pkg) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: pkg.id,
          quantity,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not reserve this package");
        return;
      }

      setConfirmedOrder(data.order);
      onOrderCreated(data.order);
      await refreshSession();
    } catch {
      setError("Network error while creating reservation.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E8E3DA] bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#1C1917] shadow-sm transition hover:bg-white"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {confirmedOrder ? (
          /* Success Pickup Ticket View */
          <div className="p-6 sm:p-7">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D8F3DC] text-[#1B4332]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-[#1C1917]">
                Surprise Bag Reserved!
              </h2>
              <p className="mt-1 text-sm text-[#57534E]">
                You just prevented{" "}
                <strong className="text-[#1B4332]">
                  {(confirmedOrder.quantity * 2.5).toFixed(1)} kg CO₂
                </strong>{" "}
                of food waste.
              </p>
            </div>

            {/* Pickup Code Ticket */}
            <div className="mt-5 rounded-2xl border-2 border-dashed border-[#1B4332]/35 bg-[#FAF8F5] p-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#57534E]">
                Show this code at pickup
              </p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-[#1B4332]">
                {confirmedOrder.pickupCode}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-[#57534E]">
                <span className="inline-flex items-center gap-1 font-medium text-[#1C1917]">
                  <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                  {confirmedOrder.pickupTime}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#1B4332]" />
                  {confirmedOrder.businessAddress}, {confirmedOrder.businessCity}
                </span>
              </div>
            </div>

            {/* Receipt Summary */}
            <div className="mt-4 space-y-2 rounded-2xl border border-[#E8E3DA] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#57534E]">Bakery</span>
                <span className="font-semibold text-[#1C1917]">
                  {confirmedOrder.businessName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">Package</span>
                <span className="font-semibold text-[#1C1917]">
                  {confirmedOrder.quantity}× {confirmedOrder.packageTitle}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">Payment</span>
                <span className="font-semibold text-[#1C1917]">
                  {confirmedOrder.payment?.method} ({confirmedOrder.payment?.status})
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E8E3DA] pt-2 text-sm">
                <span className="font-semibold text-[#1C1917]">Total</span>
                <span className="font-bold text-[#1B4332] tabular-nums">
                  €{confirmedOrder.totalPrice.toFixed(2)}
                </span>
              </div>
              {confirmedOrder.payment?.transactionId && (
                <p className="pt-1 font-mono text-[10px] text-[#57534E]">
                  Ref: {confirmedOrder.payment.transactionId}
                </p>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#E8E3DA] py-2.5 text-sm font-semibold text-[#1C1917] transition hover:bg-[#FAF8F5]"
              >
                Keep Browsing
              </button>
              <Link
                href="/orders"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] py-2.5 text-sm font-semibold text-white transition hover:bg-[#2D6A4F]"
              >
                <span>My Orders</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          /* Checkout Flow */
          <>
            <div className="relative h-44 w-full overflow-hidden bg-[#F3EFE8]">
              <img
                src={pkg.imageUrl}
                alt={pkg.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
              <div className="absolute bottom-3 left-5 right-5 text-white">
                <span className="rounded-full bg-[#D97706] px-2.5 py-0.5 text-[11px] font-bold">
                  Save {pkg.discountPercent}%
                </span>
                <h2 className="mt-1 font-display text-xl font-bold leading-tight">
                  {pkg.title}
                </h2>
                <p className="text-xs text-white/90">
                  {pkg.businessName} • {pkg.businessAddress}, {pkg.businessCity}
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {/* Pickup Reminder */}
              <div className="flex items-center justify-between rounded-2xl bg-[#FAF8F5] px-4 py-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#1C1917]">
                  <Clock className="h-4 w-4 text-[#D97706]" />
                  <span>Pickup Window: {pkg.pickupTime}</span>
                </div>
                <span className="font-semibold text-[#1B4332] tabular-nums">
                  {pkg.quantity} available
                </span>
              </div>

              {/* Quantity Stepper */}
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#E8E3DA] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[#1C1917]">
                    Number of Bags
                  </p>
                  <p className="text-xs text-[#57534E]">
                    €{pkg.discountPrice.toFixed(2)} each (was €
                    {pkg.price.toFixed(2)})
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E3DA] text-[#1C1917] transition hover:bg-[#FAF8F5] disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center text-base font-bold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(pkg.quantity, q + 1))
                    }
                    disabled={quantity >= pkg.quantity}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E3DA] text-[#1C1917] transition hover:bg-[#FAF8F5] disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div className="mt-4">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("Cash")}
                    className={`flex flex-col items-start gap-1 rounded-2xl border p-3.5 text-left transition ${
                      paymentMethod === "Cash"
                        ? "border-[#1B4332] bg-[#1B4332]/5"
                        : "border-[#E8E3DA] hover:border-[#1B4332]/40"
                    }`}
                  >
                    <Banknote className="h-5 w-5 text-[#1B4332]" />
                    <span className="text-sm font-semibold text-[#1C1917]">
                      Cash on Pickup
                    </span>
                    <span className="text-[11px] text-[#57534E]">
                      Pay at bakery counter
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("Card")}
                    className={`flex flex-col items-start gap-1 rounded-2xl border p-3.5 text-left transition ${
                      paymentMethod === "Card"
                        ? "border-[#1B4332] bg-[#1B4332]/5"
                        : "border-[#E8E3DA] hover:border-[#1B4332]/40"
                    }`}
                  >
                    <CreditCard className="h-5 w-5 text-[#1B4332]" />
                    <span className="text-sm font-semibold text-[#1C1917]">
                      Card (Stripe)
                    </span>
                    <span className="text-[11px] text-[#57534E]">
                      Instant online payment
                    </span>
                  </button>
                </div>

                {paymentMethod === "Card" && (
                  <div className="mt-3 rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] p-3 text-xs">
                    <div className="flex items-center justify-between text-[#57534E]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#1C1917]">
                        <Lock className="h-3.5 w-3.5 text-[#1B4332]" />
                        Stripe Test Card
                      </span>
                      <span className="font-mono text-[11px] text-[#1B4332]">
                        VISA •••• 4242
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#57534E]">
                      Processed securely via Stripe gateway integration (instant{" "}
                      <strong>Paid</strong> status).
                    </p>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#1B4332]/6 px-4 py-3">
                <div>
                  <p className="text-xs font-medium text-[#1B4332]">
                    Total to Pay ({paymentMethod})
                  </p>
                  <p className="inline-flex items-center gap-1 text-[11px] text-[#57534E]">
                    <Leaf className="h-3 w-3 text-[#1B4332]" />
                    You save €{totalSavings.toFixed(2)} &amp;{" "}
                    {(quantity * 2.5).toFixed(1)} kg CO₂
                  </p>
                </div>
                <span className="text-2xl font-bold text-[#1B4332] tabular-nums">
                  €{totalPrice.toFixed(2)}
                </span>
              </div>

              {error && (
                <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {/* CTA */}
              <div className="mt-5">
                {user ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmReservation}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2D6A4F] disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>
                      Confirm Reservation • €{totalPrice.toFixed(2)}
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={async () => {
                        setSubmitting(true);
                        await quickDemoLogin("Customer");
                        setSubmitting(false);
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white transition hover:bg-[#2D6A4F]"
                    >
                      Quick Sign In as Demo Customer to Reserve
                    </button>
                    <button
                      type="button"
                      onClick={() => openAuthModal("login", "Customer")}
                      className="w-full rounded-xl border border-[#E8E3DA] py-2.5 text-xs font-semibold text-[#1C1917] hover:bg-[#FAF8F5]"
                    >
                      Or Sign In / Register with Your Email
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
