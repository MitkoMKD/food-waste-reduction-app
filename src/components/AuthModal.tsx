"use client";

import React, { useEffect, useState } from "react";
import { X, Leaf, Store, User, Sparkles, Loader2 } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { SUPPORTED_CITIES, type UserRole } from "@/domain/entities";
import { useLocalization } from "./LocalizationProvider";

export function AuthModal() {
  const {
    authModalOpen,
    authModalMode,
    authModalDefaultRole,
    closeAuthModal,
    refreshSession,
    quickDemoLogin,
  } = useAuth();

  const [mode, setMode] = useState<"login" | "register">(authModalMode);
  const [role, setRole] = useState<UserRole>(authModalDefaultRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Skopje");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useLocalization();

  useEffect(() => {
    setMode(authModalMode);
    setRole(authModalDefaultRole);
    setError(null);
  }, [authModalMode, authModalDefaultRole, authModalOpen]);

  if (!authModalOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const endpoint =
        mode === "register" ? "/api/users/register" : "/api/users/login";
      const payload =
        mode === "register"
          ? { name, email, password, role, phone, city }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Authentication failed");
        return;
      }

      await refreshSession();
      closeAuthModal();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#E8E3DA] bg-white p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#57534E] transition hover:bg-[#FAF8F5] hover:text-[#1C1917]"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4332] text-white">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1C1917]">
              {mode === "login" ? t("welcomeBack") : t("joinCrumbSave")}
            </h2>
            <p className="text-xs text-[#57534E]">
              {mode === "login"
                ? t("loginDescription")
                : t("registerDescription")}
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 rounded-xl bg-[#FAF8F5] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              mode === "login"
                ? "bg-white text-[#1B4332] shadow-xs"
                : "text-[#57534E]"
            }`}
          >
            {t("signIn")}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              mode === "register"
                ? "bg-white text-[#1B4332] shadow-xs"
                : "text-[#57534E]"
            }`}
          >
            {t("createAccount")}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {mode === "register" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                  {t("accountRole")}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole("Customer")}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                      role === "Customer"
                        ? "border-[#1B4332] bg-[#1B4332]/5"
                        : "border-[#E8E3DA] hover:border-[#1B4332]/40"
                    }`}
                  >
                    <User className="h-4 w-4 text-[#1B4332]" />
                    <span className="text-sm font-semibold text-[#1C1917]">
                      {t("customer")}
                    </span>
                    <span className="text-[11px] text-[#57534E]">
                      {t("rescueSurplus")}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("Business")}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                      role === "Business"
                        ? "border-[#D97706] bg-[#FEF3C7]/40"
                        : "border-[#E8E3DA] hover:border-[#D97706]/50"
                    }`}
                  >
                    <Store className="h-4 w-4 text-[#D97706]" />
                    <span className="text-sm font-semibold text-[#1C1917]">
                      {t("business")}
                    </span>
                    <span className="text-[11px] text-[#57534E]">
                      {t("bakeryPatisserie")}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#57534E]">
                  {t("fullName")}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ivana Georgieva"
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5]/60 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1B4332] focus:bg-white"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#57534E]">
              {t("emailAddress")}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5]/60 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1B4332] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#57534E]">
              {t("password")}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5]/60 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1B4332] focus:bg-white"
            />
          </div>

          {mode === "register" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#57534E]">
                  {t("city")}
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5]/60 px-3 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                >
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#57534E]">
                  {t("phoneOptional")}
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+389 70 ..."
                  className="w-full rounded-xl border border-[#E8E3DA] bg-[#FAF8F5]/60 px-3 py-2.5 text-sm outline-none focus:border-[#1B4332] focus:bg-white"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2D6A4F] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {mode === "login" ? "Sign In" : `Create ${role} Account`}
            </span>
          </button>
        </form>

        {/* Instant Demo Accounts */}
        <div className="mt-5 rounded-2xl border border-[#E8E3DA] bg-[#FAF8F5] p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#1B4332]">
            <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
            <span>{t("oneClickDemo")}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={async () => {
                setSubmitting(true);
                await quickDemoLogin("Customer");
                setSubmitting(false);
              }}
              className="rounded-xl border border-[#1B4332]/25 bg-white px-3 py-2 text-left transition hover:border-[#1B4332] hover:bg-[#1B4332]/5"
            >
              <p className="text-xs font-semibold text-[#1B4332]">
                {t("demoCustomer")}
              </p>
              <p className="text-[10px] text-[#57534E]">Ana • Skopje</p>
            </button>
            <button
              type="button"
              onClick={async () => {
                setSubmitting(true);
                await quickDemoLogin("Business");
                setSubmitting(false);
              }}
              className="rounded-xl border border-[#D97706]/30 bg-white px-3 py-2 text-left transition hover:border-[#D97706] hover:bg-[#FEF3C7]/40"
            >
              <p className="text-xs font-semibold text-[#B45309]">
                {t("demoBakery")}
              </p>
              <p className="text-[10px] text-[#57534E]">Pekara Žito &amp; Kvas</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
