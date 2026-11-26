"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ChefHat,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  Store,
  Sparkles,
  Loader2,
  Package as PackageIcon,
  ShoppingBag,
  X,
  Banknote,
  CreditCard,
} from "lucide-react";
import {
  PACKAGE_CATEGORIES,
  PACKAGE_IMAGE_PRESETS,
  PACKAGE_STATUSES,
  SUPPORTED_CITIES,
  type OrderDTO,
  type PackageCategory,
  type PackageDTO,
  type PackageStatus,
} from "@/domain/entities";
import { calculateDiscountPercent } from "@/domain/rules";
import { useAuth } from "@/components/AuthProvider";

interface PackageFormState {
  title: string;
  description: string;
  category: PackageCategory;
  price: string;
  discountPrice: string;
  pickupStart: string;
  pickupEnd: string;
  quantity: string;
  status: PackageStatus;
  imageUrl: string;
}

const DEFAULT_PACKAGE_FORM: PackageFormState = {
  title: "",
  description: "",
  category: "Bread",
  price: "10.00",
  discountPrice: "3.50",
  pickupStart: "19:00",
  pickupEnd: "21:00",
  quantity: "4",
  status: "Available",
  imageUrl: "/images/pkg-bread.jpg",
};

export default function BusinessStudioPage() {
  const {
    user,
    business,
    loading: authLoading,
    openAuthModal,
    quickDemoLogin,
    refreshSession,
  } = useAuth();

  const [tab, setTab] = useState<"packages" | "orders">("packages");
  const [myPackages, setMyPackages] = useState<PackageDTO[]>([]);
  const [incomingOrders, setIncomingOrders] = useState<OrderDTO[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Bakery registration form
  const [bizForm, setBizForm] = useState({
    name: "",
    city: "Skopje",
    address: "",
    contact: "",
    workingHours: "06:30 – 21:00",
    commissionRate: "15",
    description: "",
    imageUrl: "/images/pkg-bread.jpg",
  });
  const [registeringBiz, setRegisteringBiz] = useState(false);

  // Package create/edit modal state
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState<number | null>(null);
  const [pkgForm, setPkgForm] =
    useState<PackageFormState>(DEFAULT_PACKAGE_FORM);
  const [savingPkg, setSavingPkg] = useState(false);

  const loadDashboardData = useCallback(async () => {
    if (!user || user.role !== "Business" || !business) return;
    setLoadingData(true);
    try {
      const [pkgRes, ordRes] = await Promise.all([
        fetch(`/api/packages?businessId=${business.id}&includeAll=true`, {
          cache: "no-store",
        }),
        fetch("/api/orders/my?scope=business", { cache: "no-store" }),
      ]);
      if (pkgRes.ok) {
        const pData = await pkgRes.json();
        setMyPackages(pData.packages ?? []);
      }
      if (ordRes.ok) {
        const oData = await ordRes.json();
        setIncomingOrders(oData.orders ?? []);
      }
    } finally {
      setLoadingData(false);
    }
  }, [user, business]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  async function handleRegisterBusiness(e: React.FormEvent) {
    e.preventDefault();
    setRegisteringBiz(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/businesses/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...bizForm,
          commissionRate: Number(bizForm.commissionRate),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not register bakery");
        return;
      }
      setFeedback("Bakery registered! You can now publish surplus packages.");
      await refreshSession();
    } catch {
      setErrorMsg("Network error registering bakery");
    } finally {
      setRegisteringBiz(false);
    }
  }

  function openCreatePackageModal() {
    setEditingPkgId(null);
    setPkgForm(DEFAULT_PACKAGE_FORM);
    setErrorMsg(null);
    setPkgModalOpen(true);
  }

  function openEditPackageModal(pkg: PackageDTO) {
    setEditingPkgId(pkg.id);
    setPkgForm({
      title: pkg.title,
      description: pkg.description ?? "",
      category: pkg.category,
      price: String(pkg.price),
      discountPrice: String(pkg.discountPrice),
      pickupStart: pkg.pickupStart,
      pickupEnd: pkg.pickupEnd,
      quantity: String(pkg.quantity),
      status: pkg.status,
      imageUrl: pkg.imageUrl,
    });
    setErrorMsg(null);
    setPkgModalOpen(true);
  }

  async function handleSavePackage(e: React.FormEvent) {
    e.preventDefault();
    setSavingPkg(true);
    setErrorMsg(null);
    setFeedback(null);

    try {
      const url = editingPkgId
        ? `/api/packages/${editingPkgId}`
        : "/api/packages";
      const method = editingPkgId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pkgForm.title,
          description: pkgForm.description,
          category: pkgForm.category,
          price: Number(pkgForm.price),
          discountPrice: Number(pkgForm.discountPrice),
          pickupStart: pkgForm.pickupStart,
          pickupEnd: pkgForm.pickupEnd,
          quantity: Number(pkgForm.quantity),
          status: editingPkgId ? pkgForm.status : undefined,
          imageUrl: pkgForm.imageUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save package");
        return;
      }

      setPkgModalOpen(false);
      setFeedback(
        editingPkgId
          ? "Surplus package updated successfully."
          : "New surplus package published to the live marketplace!"
      );
      await loadDashboardData();
    } catch {
      setErrorMsg("Network error saving package");
    } finally {
      setSavingPkg(false);
    }
  }

  async function handleDeletePackage(pkgId: number) {
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch(`/api/packages/${pkgId}`, { method: "DELETE" });
    if (res.ok) {
      setFeedback("Package removed from inventory.");
      await loadDashboardData();
    } else {
      const data = await res.json();
      setErrorMsg(data.error || "Failed to delete package");
    }
  }

  async function handleConfirmOrderHandover(order: OrderDTO) {
    setErrorMsg(null);
    setFeedback(null);
    const res = await fetch(`/api/orders/${order.id}/pickup`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pickupCode: order.pickupCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to confirm pickup");
      return;
    }
    setFeedback(
      `Order ${order.pickupCode} handed over to ${order.customerName ?? "customer"}!`
    );
    await loadDashboardData();
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1B4332]" />
      </div>
    );
  }

  // Gate 1: Must be logged in with Role = Business
  if (!user || user.role !== "Business") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-[#E8E3DA] bg-white p-8 text-center shadow-xs sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#B45309]">
            <ChefHat className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold text-[#1C1917]">
            Bakery Studio &amp; Surplus Partner Portal
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#57534E]">
            Turn unsold end-of-day bread, croissants, and sweets into extra
            revenue while welcoming new neighborhood customers. Only accounts
            with the <strong>Business</strong> role can register bakeries and
            publish surplus bags.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => quickDemoLogin("Business")}
              className="inline-flex items-center gap-2 rounded-full bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2D6A4F]"
            >
              <Sparkles className="h-4 w-4 text-[#FBBF24]" />
              <span>Demo Bakery Login (Pekara Žito &amp; Kvas)</span>
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("register", "Business")}
              className="rounded-full border border-[#D97706] bg-[#FEF3C7]/40 px-6 py-3 text-sm font-semibold text-[#92400E] transition hover:bg-[#FEF3C7]"
            >
              Register New Business Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Logged in as Business, but hasn't registered their bakery yet
  if (!business) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-[#E8E3DA] bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1B4332] text-white">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1C1917]">
                Register Your Bakery
              </h1>
              <p className="text-xs text-[#57534E]">
                POST /api/businesses/register — Set up your storefront to start
                listing surplus bags.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleRegisterBusiness} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                  Bakery / Patisserie Name
                </label>
                <input
                  required
                  value={bizForm.name}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, name: e.target.value })
                  }
                  placeholder="e.g. Pekara Sonce"
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                  City
                </label>
                <select
                  value={bizForm.city}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, city: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                >
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                Street Address
              </label>
              <input
                required
                value={bizForm.address}
                onChange={(e) =>
                  setBizForm({ ...bizForm, address: e.target.value })
                }
                placeholder="e.g. Ul. Makedonija 15, Centar"
                className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                  Contact Phone
                </label>
                <input
                  required
                  value={bizForm.contact}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, contact: e.target.value })
                  }
                  placeholder="+389 2 300 4455"
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                  Working Hours
                </label>
                <input
                  required
                  value={bizForm.workingHours}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, workingHours: e.target.value })
                  }
                  placeholder="06:30 – 21:00"
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                  Commission (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={bizForm.commissionRate}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, commissionRate: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                Short Description
              </label>
              <textarea
                rows={3}
                value={bizForm.description}
                onChange={(e) =>
                  setBizForm({ ...bizForm, description: e.target.value })
                }
                placeholder="Tell customers about your fresh breads, croissants, or evening specialties..."
                className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] p-3 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={registeringBiz}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white transition hover:bg-[#2D6A4F] disabled:opacity-60"
            >
              {registeringBiz && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Complete Bakery Registration</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Full Bakery Dashboard
  const activeStockCount = myPackages
    .filter((p) => p.status === "Available")
    .reduce((sum, p) => sum + p.quantity, 0);
  const reservedOrdersCount = incomingOrders.filter(
    (o) => o.pickupStatus === "Reserved"
  ).length;
  const completedOrdersCount = incomingOrders.filter(
    (o) => o.pickupStatus === "PickedUp"
  ).length;
  const grossRevenue = incomingOrders
    .filter((o) => o.pickupStatus !== "Cancelled")
    .reduce((sum, o) => sum + o.totalPrice, 0);
  const netRevenue = grossRevenue * (1 - business.commissionRate / 100);

  const previewDiscount = calculateDiscountPercent(
    Number(pkgForm.price) || 0,
    Number(pkgForm.discountPrice) || 0
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Bakery Studio Header */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#E8E3DA] bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#D8F3DC] px-3 py-0.5 text-xs font-semibold text-[#1B4332]">
              {business.status} Bakery Partner
            </span>
            <span className="text-xs text-[#57534E]">
              Commission: {business.commissionRate}% • Hours:{" "}
              {business.workingHours}
            </span>
          </div>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[#1C1917]">
            {business.name}
          </h1>
          <p className="text-sm text-[#57534E]">
            {business.address}, {business.city} • {business.contact}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreatePackageModal}
          className="inline-flex items-center gap-2 rounded-full bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2D6A4F]"
        >
          <Plus className="h-4 w-4" />
          <span>Publish Surplus Bag</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
            Available Bags
          </p>
          <p className="mt-1 text-3xl font-bold text-[#1B4332] tabular-nums">
            {activeStockCount}
          </p>
          <p className="text-xs text-[#57534E]">
            across {myPackages.length} listings
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
            Awaiting Pickup
          </p>
          <p className="mt-1 text-3xl font-bold text-[#D97706] tabular-nums">
            {reservedOrdersCount}
          </p>
          <p className="text-xs text-[#57534E]">reserved by customers</p>
        </div>
        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
            Completed Pickups
          </p>
          <p className="mt-1 text-3xl font-bold text-[#1B4332] tabular-nums">
            {completedOrdersCount}
          </p>
          <p className="text-xs text-[#57534E]">bags saved from waste</p>
        </div>
        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
            Net Revenue
          </p>
          <p className="mt-1 text-3xl font-bold text-[#1B4332] tabular-nums">
            €{netRevenue.toFixed(2)}
          </p>
          <p className="text-xs text-[#57534E]">
            €{grossRevenue.toFixed(2)} gross
          </p>
        </div>
      </div>

      {feedback && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-[#1B4332]/25 bg-[#D8F3DC] px-4 py-3 text-sm font-medium text-[#1B4332]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-7 flex items-center gap-2 border-b border-[#E8E3DA]">
        <button
          type="button"
          onClick={() => setTab("packages")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            tab === "packages"
              ? "border-[#1B4332] text-[#1B4332]"
              : "border-transparent text-[#57534E] hover:text-[#1C1917]"
          }`}
        >
          <PackageIcon className="h-4 w-4" />
          <span>Surplus Packages ({myPackages.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            tab === "orders"
              ? "border-[#1B4332] text-[#1B4332]"
              : "border-transparent text-[#57534E] hover:text-[#1C1917]"
          }`}
        >
          <ShoppingBag className="h-4 w-4" />
          <span>
            Incoming Orders ({incomingOrders.length})
            {reservedOrdersCount > 0 && (
              <span className="ml-1.5 rounded-full bg-[#D97706] px-2 py-0.5 text-[10px] font-bold text-white">
                {reservedOrdersCount}
              </span>
            )}
          </span>
        </button>
      </div>

      {loadingData ? (
        <div className="py-12 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#1B4332]" />
        </div>
      ) : tab === "packages" ? (
        <div className="mt-5 overflow-hidden rounded-2xl border border-[#E8E3DA] bg-white shadow-2xs">
          {myPackages.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#57534E]">
              You haven&apos;t published any surplus packages yet. Click{" "}
              <strong>Publish Surplus Bag</strong> above to create your first
              one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8E3DA] bg-[#FAF8F5] text-xs uppercase tracking-wide text-[#57534E]">
                  <tr>
                    <th className="px-5 py-3.5">Package</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Pricing</th>
                    <th className="px-4 py-3.5">Pickup Window</th>
                    <th className="px-4 py-3.5">Stock</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3DA]/80">
                  {myPackages.map((pkg) => (
                    <tr key={pkg.id} className="hover:bg-[#FAF8F5]/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={pkg.imageUrl}
                            alt={pkg.title}
                            className="h-11 w-11 rounded-xl object-cover"
                          />
                          <div>
                            <p className="font-semibold text-[#1C1917]">
                              {pkg.title}
                            </p>
                            <p className="max-w-xs truncate text-xs text-[#57534E]">
                              {pkg.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-full bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#1C1917]">
                          {pkg.category}
                        </span>
                      </td>
                      <td className="px-4 py-4 tabular-nums">
                        <span className="font-bold text-[#1B4332]">
                          €{pkg.discountPrice.toFixed(2)}
                        </span>{" "}
                        <span className="text-xs text-[#57534E] line-through">
                          €{pkg.price.toFixed(2)}
                        </span>
                        <span className="ml-1.5 rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400E]">
                          -{pkg.discountPercent}%
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-[#1C1917]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                          {pkg.pickupStart} – {pkg.pickupEnd}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-semibold tabular-nums">
                        {pkg.quantity} / {pkg.initialQuantity}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            pkg.status === "Available"
                              ? "bg-[#D8F3DC] text-[#1B4332]"
                              : pkg.status === "Sold"
                              ? "bg-[#FEF3C7] text-[#92400E]"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {pkg.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditPackageModal(pkg)}
                            className="rounded-lg border border-[#E8E3DA] p-2 text-[#1C1917] transition hover:border-[#1B4332] hover:text-[#1B4332]"
                            title="Edit package"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePackage(pkg.id)}
                            className="rounded-lg border border-[#E8E3DA] p-2 text-red-700 transition hover:border-red-300 hover:bg-red-50"
                            title="Delete package"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Incoming Orders Queue */
        <div className="mt-5 space-y-3">
          {incomingOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E8E3DA] bg-white p-10 text-center text-sm text-[#57534E]">
              No customer reservations for your bakery yet.
            </div>
          ) : (
            incomingOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E8E3DA] bg-white p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#1B4332]">
                      {order.pickupCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        order.pickupStatus === "Reserved"
                          ? "bg-[#FEF3C7] text-[#92400E]"
                          : "bg-[#D8F3DC] text-[#1B4332]"
                      }`}
                    >
                      {order.pickupStatus}
                    </span>
                    {order.payment && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] font-medium text-[#57534E]">
                        {order.payment.method === "Card" ? (
                          <CreditCard className="h-3 w-3 text-[#1B4332]" />
                        ) : (
                          <Banknote className="h-3 w-3 text-[#D97706]" />
                        )}
                        {order.payment.method} • {order.payment.status}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-semibold text-[#1C1917]">
                    {order.quantity}× {order.packageTitle} — €
                    {order.totalPrice.toFixed(2)}
                  </p>
                  <p className="text-xs text-[#57534E]">
                    Customer: <strong>{order.customerName}</strong> (
                    {order.customerEmail}
                    {order.customerPhone ? ` • ${order.customerPhone}` : ""}) •
                    Window: {order.pickupTime}
                  </p>
                </div>

                {order.pickupStatus === "Reserved" ? (
                  <button
                    type="button"
                    onClick={() => handleConfirmOrderHandover(order)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2D6A4F]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Verify &amp; Mark Picked Up</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332]">
                    <CheckCircle2 className="h-4 w-4" />
                    Handed Over
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Create / Edit Package Modal */}
      {pkgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E8E3DA] bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setPkgModalOpen(false)}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#57534E] hover:bg-[#FAF8F5]"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="font-display text-2xl font-bold text-[#1C1917]">
              {editingPkgId ? "Edit Surplus Package" : "Publish Surplus Package"}
            </h2>
            <p className="text-xs text-[#57534E]">
              {editingPkgId
                ? `PUT /api/packages/${editingPkgId}`
                : "POST /api/packages — Appears instantly on the marketplace"}
            </p>

            {errorMsg && (
              <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSavePackage} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                  Package Title
                </label>
                <input
                  required
                  value={pkgForm.title}
                  onChange={(e) =>
                    setPkgForm({ ...pkgForm, title: e.target.value })
                  }
                  placeholder="e.g. Evening Sourdough & Seeded Rolls Bag"
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                    Category
                  </label>
                  <select
                    value={pkgForm.category}
                    onChange={(e) =>
                      setPkgForm({
                        ...pkgForm,
                        category: e.target.value as PackageCategory,
                      })
                    }
                    className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                  >
                    {PACKAGE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                    Original Price (€)
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="1"
                    required
                    value={pkgForm.price}
                    onChange={(e) =>
                      setPkgForm({ ...pkgForm, price: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#1B4332] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                    Discount Price (€){" "}
                    {previewDiscount > 0 && (
                      <span className="text-[#D97706]">
                        (-{previewDiscount}%)
                      </span>
                    )}
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0.5"
                    required
                    value={pkgForm.discountPrice}
                    onChange={(e) =>
                      setPkgForm({ ...pkgForm, discountPrice: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#1B4332] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                    Pickup Start
                  </label>
                  <input
                    type="time"
                    required
                    value={pkgForm.pickupStart}
                    onChange={(e) =>
                      setPkgForm({ ...pkgForm, pickupStart: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                    Pickup End
                  </label>
                  <input
                    type="time"
                    required
                    value={pkgForm.pickupEnd}
                    onChange={(e) =>
                      setPkgForm({ ...pkgForm, pickupEnd: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                    Bags Available
                  </label>
                  <input
                    type="number"
                    min={editingPkgId ? 0 : 1}
                    max={100}
                    required
                    value={pkgForm.quantity}
                    onChange={(e) =>
                      setPkgForm({ ...pkgForm, quantity: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#1B4332] focus:bg-white"
                  />
                </div>
              </div>

              {editingPkgId && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                    Package Status
                  </label>
                  <select
                    value={pkgForm.status}
                    onChange={(e) =>
                      setPkgForm({
                        ...pkgForm,
                        status: e.target.value as PackageStatus,
                      })
                    }
                    className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                  >
                    {PACKAGE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                  Description (What&apos;s typically inside?)
                </label>
                <textarea
                  rows={2}
                  value={pkgForm.description}
                  onChange={(e) =>
                    setPkgForm({ ...pkgForm, description: e.target.value })
                  }
                  placeholder="e.g. 1 crusty sourdough loaf, 2 sesame rolls, and 1 savory pastry..."
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] p-3 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#57534E]">
                  Package Photography Preset
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {PACKAGE_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() =>
                        setPkgForm({ ...pkgForm, imageUrl: preset.url })
                      }
                      className={`overflow-hidden rounded-xl border-2 transition ${
                        pkgForm.imageUrl === preset.url
                          ? "border-[#1B4332] ring-2 ring-[#1B4332]/20"
                          : "border-transparent opacity-75 hover:opacity-100"
                      }`}
                      title={preset.label}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="h-12 w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPkgModalOpen(false)}
                  className="rounded-xl border border-[#E8E3DA] px-4 py-2.5 text-sm font-semibold text-[#57534E] hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPkg}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2D6A4F] disabled:opacity-60"
                >
                  {savingPkg && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {editingPkgId ? "Save Changes" : "Publish to Marketplace"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
