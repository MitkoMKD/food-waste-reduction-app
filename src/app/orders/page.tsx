"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Clock,
  MapPin,
  CheckCircle2,
  Leaf,
  CreditCard,
  Banknote,
  Star,
  Loader2,
  Ticket,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import type { OrderDTO } from "@/domain/entities";
import { useAuth } from "@/components/AuthProvider";

export default function OrdersPage() {
  const {
    user,
    impact,
    loading: authLoading,
    openAuthModal,
    quickDemoLogin,
    refreshSession,
  } = useAuth();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/orders/my", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleConfirmPickup(order: OrderDTO) {
    setConfirmingId(order.id);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/pickup`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickupCode: order.pickupCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not confirm pickup");
        return;
      }
      setMessage(
        `Pickup confirmed for ${order.packageTitle}! ${
          order.payment?.method === "Cash"
            ? "Cash payment marked as Paid."
            : ""
        }`
      );
      await loadOrders();
      await refreshSession();
    } catch {
      setError("Network error while confirming pickup");
    } finally {
      setConfirmingId(null);
    }
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1B4332]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-[#E8E3DA] bg-white p-8 text-center shadow-xs sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D8F3DC] text-[#1B4332]">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold text-[#1C1917]">
            Your Rescued Bakery Orders
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#57534E]">
            Sign in to view your active pickup verification codes, confirm
            handover at the bakery counter, and track your CO₂ waste savings.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => quickDemoLogin("Customer")}
              className="inline-flex items-center gap-2 rounded-full bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2D6A4F]"
            >
              <Sparkles className="h-4 w-4 text-[#FBBF24]" />
              <span>Demo Customer Login (Ana)</span>
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("login", "Customer")}
              className="rounded-full border border-[#E8E3DA] px-6 py-3 text-sm font-semibold text-[#1C1917] transition hover:bg-[#FAF8F5]"
            >
              Sign In with Email
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeOrders = orders.filter((o) => o.pickupStatus === "Reserved");
  const pastOrders = orders.filter((o) => o.pickupStatus !== "Reserved");

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Sustainability Summary */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#1C1917] sm:text-4xl">
            My Orders &amp; Pickups
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Show your pickup code at the bakery counter and confirm pickup once
            handed over.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2D6A4F]"
        >
          <span>Rescue Another Bag</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Personal Impact Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
            Bags Rescued
          </p>
          <p className="mt-1 text-3xl font-bold text-[#1B4332] tabular-nums">
            {impact.bagsRescued}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
            Money Saved
          </p>
          <p className="mt-1 text-3xl font-bold text-[#D97706] tabular-nums">
            €{impact.moneySaved.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
            CO₂ Emissions Avoided
          </p>
          <p className="mt-1 flex items-baseline gap-1.5 text-3xl font-bold text-[#1B4332] tabular-nums">
            <Leaf className="h-5 w-5 text-[#1B4332]" />
            {impact.co2SavedKg} kg
          </p>
        </div>
      </div>

      {message && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-[#1B4332]/25 bg-[#D8F3DC] px-4 py-3 text-sm font-medium text-[#1B4332]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#1B4332]" />
        </div>
      ) : (
        <>
          {/* Active Reserved Orders */}
          <section className="mt-8">
            <h2 className="font-display text-xl font-bold text-[#1C1917]">
              Ready for Pickup ({activeOrders.length})
            </h2>

            {activeOrders.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-[#E8E3DA] bg-white p-8 text-center text-sm text-[#57534E]">
                No active reservations right now.{" "}
                <Link
                  href="/"
                  className="font-semibold text-[#1B4332] underline"
                >
                  Browse tonight&apos;s surplus bags
                </Link>
                .
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {activeOrders.map((order) => (
                  <div
                    key={order.id}
                    className="overflow-hidden rounded-3xl border border-[#1B4332]/25 bg-white shadow-sm"
                  >
                    <div className="grid items-center gap-4 p-5 sm:grid-cols-12">
                      <div className="flex items-center gap-4 sm:col-span-7">
                        <img
                          src={order.packageImageUrl}
                          alt={order.packageTitle}
                          className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
                              Reserved
                            </span>
                            <span className="text-xs font-semibold text-[#1B4332]">
                              {order.businessName}
                            </span>
                          </div>
                          <h3 className="mt-1 font-display text-lg font-bold text-[#1C1917]">
                            {order.quantity}× {order.packageTitle}
                          </h3>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#57534E]">
                            <span className="inline-flex items-center gap-1 font-medium text-[#1C1917]">
                              <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                              {order.pickupTime}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#1B4332]" />
                              {order.businessAddress}, {order.businessCity}
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-3 text-xs">
                            <span className="font-bold text-[#1B4332] tabular-nums">
                              €{order.totalPrice.toFixed(2)}
                            </span>
                            {order.payment && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                                {order.payment.method === "Card" ? (
                                  <CreditCard className="h-3 w-3 text-[#1B4332]" />
                                ) : (
                                  <Banknote className="h-3 w-3 text-[#D97706]" />
                                )}
                                {order.payment.method} • {order.payment.status}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Pickup Code & Confirm Action */}
                      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-dashed border-[#1B4332]/30 bg-[#FAF8F5] p-4 sm:col-span-5">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#57534E]">
                            <Ticket className="h-3.5 w-3.5 text-[#1B4332]" />
                            Pickup Code
                          </span>
                          <span className="font-mono text-lg font-bold tracking-wider text-[#1B4332]">
                            {order.pickupCode}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={confirmingId === order.id}
                          onClick={() => handleConfirmPickup(order)}
                          className="flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2D6A4F] disabled:opacity-60"
                        >
                          {confirmingId === order.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          <span>Confirm Bag Picked Up</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Past Rescued Orders */}
          <section className="mt-10">
            <h2 className="font-display text-xl font-bold text-[#1C1917]">
              Completed Rescues ({pastOrders.length})
            </h2>

            {pastOrders.length === 0 ? (
              <p className="mt-2 text-sm text-[#57534E]">
                Your completed pickups will appear here.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {pastOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E8E3DA] bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3.5">
                      <img
                        src={order.packageImageUrl}
                        alt={order.packageTitle}
                        className="h-14 w-14 rounded-xl object-cover"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#D8F3DC] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                            <CheckCircle2 className="h-3 w-3" />
                            {order.pickupStatus}
                          </span>
                          <span className="text-xs font-medium text-[#57534E]">
                            {order.businessName}
                          </span>
                        </div>
                        <p className="mt-0.5 font-semibold text-[#1C1917]">
                          {order.quantity}× {order.packageTitle}
                        </p>
                        <p className="text-xs text-[#57534E]">
                          Code: <span className="font-mono">{order.pickupCode}</span> •{" "}
                          {order.payment?.method} ({order.payment?.status}) • €
                          {order.totalPrice.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/bakeries/${order.businessId}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E3DA] px-3.5 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#D97706] hover:bg-[#FEF3C7]/40"
                    >
                      <Star className="h-3.5 w-3.5 text-[#D97706]" />
                      <span>Rate Bakery</span>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
