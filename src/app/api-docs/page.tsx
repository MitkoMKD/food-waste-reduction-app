"use client";

import React, { useEffect, useState } from "react";
import {
  Play,
  KeyRound,
  Layers,
  Database,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Lock,
  CheckCircle2,
  Loader2,
  Copy,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

interface EndpointSpec {
  id: string;
  tag: "Users" | "Businesses" | "Packages" | "Orders" | "Ratings" | "System";
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  summary: string;
  requiresAuth: boolean;
  roleNote?: string;
  defaultPathParam?: string;
  defaultQuery?: string;
  defaultBody?: string;
}

const ENDPOINTS: EndpointSpec[] = [
  {
    id: "users-register",
    tag: "Users",
    method: "POST",
    path: "/api/users/register",
    summary: "Register a new Customer or Business account (returns JWT)",
    requiresAuth: false,
    defaultBody: JSON.stringify(
      {
        name: "Jovana Stojkovska",
        email: "jovana.test@crumbsave.app",
        password: "Password123!",
        role: "Customer",
        city: "Skopje",
        phone: "+389 70 123 456",
      },
      null,
      2
    ),
  },
  {
    id: "users-login",
    tag: "Users",
    method: "POST",
    path: "/api/users/login",
    summary: "Login with email & password, returns signed HS256 JWT token",
    requiresAuth: false,
    defaultBody: JSON.stringify(
      {
        email: "ana@crumbsave.app",
        password: "Customer123!",
      },
      null,
      2
    ),
  },
  {
    id: "users-me",
    tag: "Users",
    method: "GET",
    path: "/api/users/me",
    summary: "Fetch current authenticated user profile, owned bakery & CO₂ impact",
    requiresAuth: true,
  },
  {
    id: "biz-register",
    tag: "Businesses",
    method: "POST",
    path: "/api/businesses/register",
    summary: "Register a new bakery storefront (Business role required)",
    requiresAuth: true,
    roleNote: "Business Role",
    defaultBody: JSON.stringify(
      {
        name: "Pekara Nova Kora",
        city: "Skopje",
        address: "Ul. Orce Nikolov 77",
        contact: "+389 2 320 9900",
        workingHours: "07:00 – 21:00",
        commissionRate: 15,
        description: "Stone-oven rustic breads and evening pastries",
      },
      null,
      2
    ),
  },
  {
    id: "biz-list",
    tag: "Businesses",
    method: "GET",
    path: "/api/businesses",
    summary: "List all participating bakeries with average ratings & active bags",
    requiresAuth: false,
    defaultQuery: "city=Skopje",
  },
  {
    id: "biz-detail",
    tag: "Businesses",
    method: "GET",
    path: "/api/businesses/{id}",
    summary: "Get bakery details, its active surplus packages, and reviews",
    requiresAuth: false,
    defaultPathParam: "1",
  },
  {
    id: "pkg-list",
    tag: "Packages",
    method: "GET",
    path: "/api/packages",
    summary: "List active surplus packages with filters (city, category, time)",
    requiresAuth: false,
    defaultQuery: "city=Skopje&category=Bread",
  },
  {
    id: "pkg-create",
    tag: "Packages",
    method: "POST",
    path: "/api/packages",
    summary: "Create a new surplus package (Business role only)",
    requiresAuth: true,
    roleNote: "Business Role",
    defaultBody: JSON.stringify(
      {
        title: "Late-Evening Sourdough Surprise Bag",
        description: "Fresh daily artisan loaves and rolls",
        category: "Bread",
        price: 10.5,
        discountPrice: 3.9,
        pickupStart: "19:00",
        pickupEnd: "21:00",
        quantity: 3,
      },
      null,
      2
    ),
  },
  {
    id: "pkg-update",
    tag: "Packages",
    method: "PUT",
    path: "/api/packages/{id}",
    summary: "Update an existing surplus package (owning Business only)",
    requiresAuth: true,
    roleNote: "Business Owner",
    defaultPathParam: "1",
    defaultBody: JSON.stringify(
      {
        discountPrice: 4.0,
        quantity: 5,
      },
      null,
      2
    ),
  },
  {
    id: "pkg-delete",
    tag: "Packages",
    method: "DELETE",
    path: "/api/packages/{id}",
    summary: "Delete a surplus package (owning Business only)",
    requiresAuth: true,
    roleNote: "Business Owner",
    defaultPathParam: "1",
  },
  {
    id: "orders-create",
    tag: "Orders",
    method: "POST",
    path: "/api/orders",
    summary: "Reserve a surplus package (atomic inventory decrement + Payment)",
    requiresAuth: true,
    defaultBody: JSON.stringify(
      {
        packageId: 1,
        quantity: 1,
        paymentMethod: "Cash",
      },
      null,
      2
    ),
  },
  {
    id: "orders-my",
    tag: "Orders",
    method: "GET",
    path: "/api/orders/my",
    summary: "Get logged-in user's orders (or ?scope=business for bakery staff)",
    requiresAuth: true,
    defaultQuery: "",
  },
  {
    id: "orders-pickup",
    tag: "Orders",
    method: "PUT",
    path: "/api/orders/{id}/pickup",
    summary: "Confirm pickup of reserved order (settles Cash payment to Paid)",
    requiresAuth: true,
    defaultPathParam: "1",
    defaultBody: JSON.stringify({}, null, 2),
  },
  {
    id: "ratings-create",
    tag: "Ratings",
    method: "POST",
    path: "/api/ratings",
    summary: "Rate a bakery 1–5 stars with an optional comment",
    requiresAuth: true,
    defaultBody: JSON.stringify(
      {
        businessId: 1,
        stars: 5,
        comment: "Incredible warm sourdough and fast pickup!",
      },
      null,
      2
    ),
  },
  {
    id: "system-health",
    tag: "System",
    method: "GET",
    path: "/api/health",
    summary: "Verify application server & PostgreSQL connectivity",
    requiresAuth: false,
  },
];

const METHOD_COLORS: Record<EndpointSpec["method"], string> = {
  GET: "bg-emerald-100 text-emerald-800 border-emerald-200",
  POST: "bg-amber-100 text-amber-800 border-amber-200",
  PUT: "bg-sky-100 text-sky-800 border-sky-200",
  DELETE: "bg-rose-100 text-rose-800 border-rose-200",
};

export default function ApiDocsPage() {
  const { user, token, quickDemoLogin } = useAuth();
  const [bearerToken, setBearerToken] = useState("");
  const [openEndpoint, setOpenEndpoint] = useState<string>("pkg-list");
  const [pathParams, setPathParams] = useState<Record<string, string>>({});
  const [queryStrings, setQueryStrings] = useState<Record<string, string>>({});
  const [bodies, setBodies] = useState<Record<string, string>>({});
  const [responses, setResponses] = useState<
    Record<string, { status: number; ms: number; body: string }>
  >({});
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (token) {
      setBearerToken(token);
    }
  }, [token]);

  async function executeEndpoint(ep: EndpointSpec) {
    setExecutingId(ep.id);
    const start = performance.now();
    try {
      let url = ep.path;
      if (ep.path.includes("{id}")) {
        const val = pathParams[ep.id] ?? ep.defaultPathParam ?? "1";
        url = url.replace("{id}", encodeURIComponent(val));
      }
      const q = (queryStrings[ep.id] ?? ep.defaultQuery ?? "").trim();
      if (q) {
        url += `?${q}`;
      }

      const headers: Record<string, string> = {};
      if (bearerToken.trim()) {
        headers["Authorization"] = `Bearer ${bearerToken.trim()}`;
      }

      const init: RequestInit = { method: ep.method, headers };
      if (ep.method === "POST" || ep.method === "PUT") {
        headers["Content-Type"] = "application/json";
        init.body = bodies[ep.id] ?? ep.defaultBody ?? "{}";
      }

      const res = await fetch(url, init);
      const ms = Math.round(performance.now() - start);
      const text = await res.text();
      let formatted = text;
      try {
        const parsed = JSON.parse(text);
        formatted = JSON.stringify(parsed, null, 2);
        if (parsed.token && typeof parsed.token === "string") {
          setBearerToken(parsed.token);
        }
      } catch {
        // leave raw
      }

      setResponses((prev) => ({
        ...prev,
        [ep.id]: { status: res.status, ms, body: formatted },
      }));
    } catch (err) {
      setResponses((prev) => ({
        ...prev,
        [ep.id]: {
          status: 0,
          ms: Math.round(performance.now() - start),
          body: String(err),
        },
      }));
    } finally {
      setExecutingId(null);
    }
  }

  const tags = [
    "Users",
    "Businesses",
    "Packages",
    "Orders",
    "Ratings",
    "System",
  ] as const;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D8F3DC] px-3 py-1 text-xs font-semibold text-[#1B4332]">
            OpenAPI 3.0.3 • Interactive Swagger Explorer
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#1C1917] sm:text-4xl">
            CrumbSave REST API &amp; Clean Architecture
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#57534E]">
            Test every MVP endpoint live with JWT Bearer authentication against
            the real PostgreSQL database.
          </p>
        </div>

        <a
          href="/api/openapi"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[#E8E3DA] bg-white px-4 py-2.5 text-xs font-semibold text-[#1B4332] shadow-2xs transition hover:border-[#1B4332]"
        >
          <span>Raw /api/openapi JSON</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* 4-Layer Architecture & Schema Overview */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1B4332]">
            <Layers className="h-4 w-4" />
            <span>4-Layer Clean Architecture</span>
          </div>
          <ul className="mt-3 space-y-1.5 text-xs text-[#57534E]">
            <li>
              <strong className="text-[#1C1917]">1. API Layer</strong> (
              <code>src/app/api/*</code>): REST Route Handlers, JWT Guards,
              OpenAPI Spec
            </li>
            <li>
              <strong className="text-[#1C1917]">2. Application Layer</strong> (
              <code>src/application/services/*</code>): Use cases, atomic order
              transactions, pickup verification
            </li>
            <li>
              <strong className="text-[#1C1917]">3. Domain Layer</strong> (
              <code>src/domain/*</code>): Entities, enums, discount/pickup
              window rules, Zod validators
            </li>
            <li>
              <strong className="text-[#1C1917]">
                4. Infrastructure Layer
              </strong>{" "}
              (<code>src/db/*</code>, <code>src/infrastructure/*</code>):
              PostgreSQL + Drizzle ORM, HS256 JWT Auth, Cash/Stripe Gateway,
              Seed Data
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1B4332]">
            <Database className="h-4 w-4" />
            <span>PostgreSQL Core Entities (6 Tables)</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {[
              ["users", "Id, Name, Email, Role, PasswordHash, Phone"],
              ["businesses", "Id, Name, City, Address, WorkingHours, Commission"],
              ["packages", "Id, BusinessId, Category, Price, DiscountPrice, Qty"],
              ["orders", "Id, UserId, PackageId, TotalPrice, PickupCode, Status"],
              ["payments", "Id, OrderId, Method [Cash/Card], Status, TxId"],
              ["ratings", "Id, UserId, BusinessId, Stars (1–5), Comment"],
            ].map(([table, cols]) => (
              <div
                key={table}
                className="rounded-xl border border-[#E8E3DA]/80 bg-[#FAF8F5] p-2.5"
              >
                <p className="font-mono font-bold text-[#1B4332]">{table}</p>
                <p className="mt-0.5 text-[11px] text-[#57534E]">{cols}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* JWT Bearer Token Bar */}
      <div className="mt-6 rounded-2xl border border-[#1B4332]/25 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#D97706]" />
            <span className="text-sm font-bold text-[#1C1917]">
              JWT Bearer Authorization
            </span>
            {user && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D8F3DC] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                <CheckCircle2 className="h-3 w-3" />
                Active: {user.name} ({user.role})
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => quickDemoLogin("Customer")}
              className="rounded-lg border border-[#1B4332]/30 bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#D8F3DC]"
            >
              Get Customer JWT
            </button>
            <button
              type="button"
              onClick={() => quickDemoLogin("Business")}
              className="rounded-lg border border-[#D97706]/40 bg-[#FEF3C7]/40 px-3 py-1.5 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
            >
              Get Business JWT
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <input
            type="text"
            value={bearerToken}
            onChange={(e) => setBearerToken(e.target.value)}
            placeholder="Paste JWT Bearer token here or click Get Customer / Business JWT above..."
            className="flex-1 rounded-xl border border-[#E8E3DA] bg-[#FAF8F5] px-3.5 py-2 font-mono text-xs text-[#1C1917] outline-none focus:border-[#1B4332] focus:bg-white"
          />
          {bearerToken && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(bearerToken);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E8E3DA] px-3 py-2 text-xs font-semibold text-[#57534E] hover:bg-[#FAF8F5]"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? "Copied" : "Copy"}
            </button>
          )}
        </div>
      </div>

      {/* Grouped Endpoints */}
      <div className="mt-8 space-y-8">
        {tags.map((tag) => {
          const group = ENDPOINTS.filter((e) => e.tag === tag);
          return (
            <section key={tag}>
              <h2 className="font-display text-xl font-bold text-[#1C1917]">
                {tag}
              </h2>
              <div className="mt-3 space-y-2.5">
                {group.map((ep) => {
                  const isOpen = openEndpoint === ep.id;
                  const resp = responses[ep.id];

                  return (
                    <div
                      key={ep.id}
                      className="overflow-hidden rounded-2xl border border-[#E8E3DA] bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenEndpoint(isOpen ? "" : ep.id)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[#FAF8F5]/70"
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`w-16 rounded-lg border py-1 text-center font-mono text-xs font-bold ${METHOD_COLORS[ep.method]}`}
                          >
                            {ep.method}
                          </span>
                          <span className="font-mono text-sm font-semibold text-[#1C1917]">
                            {ep.path}
                          </span>
                          <span className="text-xs text-[#57534E]">
                            — {ep.summary}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {ep.requiresAuth && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] font-medium text-[#57534E]">
                              <Lock className="h-3 w-3 text-[#D97706]" />
                              {ep.roleNote ?? "JWT"}
                            </span>
                          )}
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-[#57534E]" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-[#57534E]" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t border-[#E8E3DA] bg-[#FAF8F5]/60 p-4">
                          <div className="grid gap-4 lg:grid-cols-2">
                            {/* Request Builder */}
                            <div className="space-y-3">
                              {ep.path.includes("{id}") && (
                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                                    Path Parameter: <code>id</code>
                                  </label>
                                  <input
                                    type="text"
                                    value={
                                      pathParams[ep.id] ??
                                      ep.defaultPathParam ??
                                      "1"
                                    }
                                    onChange={(e) =>
                                      setPathParams((p) => ({
                                        ...p,
                                        [ep.id]: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-xl border border-[#E8E3DA] bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#1B4332]"
                                  />
                                </div>
                              )}

                              {ep.method === "GET" &&
                                ep.defaultQuery !== undefined && (
                                  <div>
                                    <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                                      Query String (optional)
                                    </label>
                                    <input
                                      type="text"
                                      value={
                                        queryStrings[ep.id] ?? ep.defaultQuery
                                      }
                                      onChange={(e) =>
                                        setQueryStrings((q) => ({
                                          ...q,
                                          [ep.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="e.g. city=Skopje&category=Bread"
                                      className="w-full rounded-xl border border-[#E8E3DA] bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#1B4332]"
                                    />
                                  </div>
                                )}

                              {(ep.method === "POST" ||
                                ep.method === "PUT") && (
                                <div>
                                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                                    JSON Request Body
                                  </label>
                                  <textarea
                                    rows={7}
                                    value={bodies[ep.id] ?? ep.defaultBody ?? "{}"}
                                    onChange={(e) =>
                                      setBodies((b) => ({
                                        ...b,
                                        [ep.id]: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-xl border border-[#E8E3DA] bg-white p-3 font-mono text-xs outline-none focus:border-[#1B4332]"
                                  />
                                </div>
                              )}

                              <button
                                type="button"
                                disabled={executingId === ep.id}
                                onClick={() => executeEndpoint(ep)}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2D6A4F] disabled:opacity-60"
                              >
                                {executingId === ep.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Play className="h-3.5 w-3.5" />
                                )}
                                <span>Execute {ep.method} Request</span>
                              </button>
                            </div>

                            {/* Response Viewer */}
                            <div>
                              <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#57534E]">
                                <span>Live Server Response</span>
                                {resp && (
                                  <span
                                    className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                                      resp.status >= 200 && resp.status < 300
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "bg-rose-100 text-rose-800"
                                    }`}
                                  >
                                    HTTP {resp.status} • {resp.ms} ms
                                  </span>
                                )}
                              </div>
                              <pre className="max-h-64 overflow-auto rounded-xl border border-[#E8E3DA] bg-[#1C1917] p-3.5 font-mono text-xs text-[#FAF8F5]">
                                {resp
                                  ? resp.body
                                  : "// Click 'Execute' to send a live request to this endpoint."}
                              </pre>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
