# CrumbSave — Improvement Roadmap

> Companion to [PROJECT_ANALYSIS.md](PROJECT_ANALYSIS.md). Finding IDs (S#, C#, P#, Q#, U#) refer to that document.
> Effort sizes are relative: **S** = small, isolated change · **M** = several files / one feature · **L** = cross-cutting or new subsystem.

---

## 1. Where the Project Stands Today

| Area | Status | Summary |
| --- | --- | --- |
| Architecture | 🟢 Good | Clean 4-layer split; services shared by SSR and REST; Zod on every write |
| Type safety | 🟢 Good | `tsc --noEmit` passes |
| Security | 🔴 Weak | Fallback JWT secret, fake "Paid" card payments, self-confirmed pickup, demo seed in all envs, JWT echoed to JS |
| Data integrity | 🔴 Weak | Overselling race, non-atomic pickup, cascade-deletes of orders, float money, no dates on pickup windows |
| Business workflows | 🟠 Partial | No cancel/refund/no-show, no expiry, no admin, unverified ratings |
| Performance | 🟠 Partial | Full-table scans + JS filtering, no indexes, `pg.Pool` on Workers |
| Quality / tooling | 🔴 Weak | Lint fails, zero tests, no migrations, no CI |
| UX / i18n / a11y | 🟠 Partial | Nice visuals; i18n ~20% covered; modals not accessible |

```mermaid
quadrantChart
  title Effort vs Impact of the main work streams
  x-axis Low effort --> High effort
  y-axis Low impact --> High impact
  quadrant-1 Plan carefully
  quadrant-2 Do first
  quadrant-3 Fill-ins
  quadrant-4 Avoid / defer
  JWT secret and token echo: [0.1, 0.9]
  Atomic stock decrement: [0.2, 0.92]
  Pickup authorization: [0.25, 0.85]
  Demo seed gating: [0.15, 0.75]
  Lint and CI: [0.2, 0.6]
  Real Stripe flow: [0.7, 0.95]
  Dated pickup windows: [0.55, 0.8]
  Cancel and refund: [0.5, 0.75]
  SQL filtering and indexes: [0.4, 0.65]
  Admin panel: [0.7, 0.7]
  Full i18n: [0.45, 0.45]
  Notifications: [0.6, 0.6]
  Native mobile app: [0.95, 0.5]
```

---

## 2. Guiding Principles

1. **Trust before features.** No new features ship to real users until money, inventory, and identity are correct (Phase 0–1).
2. **The database enforces invariants.** Constraints, unique indexes, and conditional updates — not just service code.
3. **Every bug fixed gets a test.** The test suite grows from zero alongside the fixes.
4. **Keep the layering.** New logic goes in `application/` + `domain/`; routes stay thin.
5. **Ship behind flags.** Demo mode, Stripe live mode, and new features are environment-gated.

---

## 3. Roadmap at a Glance

```mermaid
flowchart LR
  P0["Phase 0<br/>Stabilize & Secure"] --> P1["Phase 1<br/>Data Integrity &<br/>Core Workflows"]
  P1 --> P2["Phase 2<br/>Platform Foundations<br/>(tests, CI, perf, ops)"]
  P2 --> P3["Phase 3<br/>Product Growth<br/>(admin, notifications, UX)"]
  P3 --> P4["Phase 4<br/>Scale & Differentiate<br/>(payouts, mobile, analytics)"]

  P0 -. enables .-> P2
```

| Phase | Goal | Exit criteria |
| --- | --- | --- |
| **0 — Stabilize & Secure** | Close exploitable holes; make tooling green | All Critical/High security findings closed; `npm run lint` passes |
| **1 — Data Integrity & Core Workflows** | Orders, stock, payments, and time are correct | Concurrency tests prove no overselling; cancel/refund/expiry work end-to-end |
| **2 — Platform Foundations** | Safe to iterate quickly | CI with tests on every PR; migrations; observability; p95 list endpoints fast with 10k packages |
| **3 — Product Growth** | Better experience for customers and bakeries | Admin panel live; notifications; full i18n; WCAG AA on core flows |
| **4 — Scale & Differentiate** | Revenue, retention, reach | Automated bakery payouts; PWA/mobile; bakery analytics; partner API |

---

## 4. Phase 0 — Stabilize & Secure

**Objective:** remove every issue that lets a user steal food, forge identity, or corrupt history.

| ID | Task | Findings | Effort | Acceptance criteria |
| --- | --- | --- | --- | --- |
| 0.1 | Require `JWT_SECRET` (≥ 32 bytes); fail at startup otherwise | S1 | S | App refuses to start without the env var; no literal secret in repo |
| 0.2 | Stop returning `token` from `GET /api/users/me`; API docs page uses cookie or manual paste | S5 | S | Response contains no JWT; API docs still usable |
| 0.3 | Gate seeding + demo login behind `ENABLE_DEMO=true`; move seed to `npm run db:seed` script; remove `ensureSeedData()` from services | S4, P5 | M | Production with empty DB has no known-password accounts; demo buttons hidden when flag off |
| 0.4 | Pickup confirmation: bakery owner only, `pickupCode` **required** and typed by staff (not pre-filled) | S3 | S | Customer `PUT /pickup` → 403; wrong/missing code → 400; UI has a code input |
| 0.5 | Card payments never default to `Paid`; until 1.4 ships, disable Card or mark `Pending` | S2 | S | No code path writes `Paid` without provider confirmation |
| 0.6 | Change `orders.package_id` FK to `restrict`; replace hard delete with `status = 'Archived'` | S7 | S | Deleting a package with orders is impossible; history preserved |
| 0.7 | Remove `commissionRate` from business input; default from platform config | S8 | S | Register payload ignores commission |
| 0.8 | Enforce `businesses.status = 'Active'` in listing, package creation, and ordering | S9 | S | Suspended bakery invisible and cannot sell |
| 0.9 | Lint green: ignore `.open-next/**`, `.wrangler/**`; fix 6 source errors | Q1, Q2 | S | `npm run lint` exits 0 |
| 0.10 | Malformed JSON → 400; validate query params with Zod | C10, C11 | S | Fuzzed bodies never return 500 |
| 0.11 | Basic rate limiting on `/api/users/login`, `/register`, `/orders` | S10 | M | >N attempts/min per IP returns 429 |
| 0.12 | Security headers (CSP, `frame-ancestors`, `Referrer-Policy`) | S13 | S | Headers present on all responses |

---

## 5. Phase 1 — Data Integrity & Core Workflows

**Objective:** inventory, money, and time behave correctly under concurrency and across days.

### 1.1 Race-free reservations — C1, C3 · **M**

```sql
UPDATE packages
SET quantity = quantity - $n,
    status   = CASE WHEN quantity - $n = 0 THEN 'Sold' ELSE status END
WHERE id = $id AND status = 'Available' AND quantity >= $n
  AND pickup_end_at > now()
RETURNING *;
```

- 0 rows → 409 "sold out".
- Move payment creation **out** of the DB transaction (reserve → commit → pay).
- **Acceptance:** a test firing 50 parallel orders at a package with quantity 10 yields exactly 10 orders.

### 1.2 Dated pickup windows & automatic expiry — C5, C6 · **M**

- Replace `pickup_start`/`pickup_end`/`pickup_time` text with `pickup_start_at`/`pickup_end_at timestamptz`.
- Render labels ("Today", "Tomorrow", date) client-side in `Europe/Skopje`.
- Marketplace queries filter `pickup_end_at > now()`; scheduled job (Cloudflare Cron Trigger) sets `Expired`.
- **Acceptance:** yesterday's packages never appear; labels correct across midnight.

### 1.3 Money & order snapshots — C7, C8 · **M**

- Store all amounts as integer cents (`price_cents`, `total_cents`, …).
- Orders snapshot `unit_price_cents`, `original_unit_price_cents`, `pickup_start_at`, `pickup_end_at`, `package_title`.
- **Acceptance:** editing a package never changes existing order values.

### 1.4 Real payment flow (Stripe) — S2, C3 · **L**

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant DB
  participant Stripe
  UI->>API: POST /api/orders (Card)
  API->>DB: reserve stock + order(status=AwaitingPayment)
  API->>Stripe: create PaymentIntent (idempotency key = order id)
  API-->>UI: client_secret
  UI->>Stripe: confirm with Elements
  Stripe-->>API: webhook payment_intent.succeeded
  API->>DB: payment=Paid, order=Reserved
  Note over API,DB: Unpaid after N min → release stock
```

- Signed webhook endpoint, idempotent handlers, refund support.
- **Acceptance:** an order is `Paid` only after a verified webhook; abandoned checkouts release stock.

### 1.5 Cancellation, no-show, refunds — C4 · **M**

| Transition | Who | Effect |
| --- | --- | --- |
| `Reserved → Cancelled` (before window) | Customer | Restock; refund if Card |
| `Reserved → Cancelled` | Bakery | Restock not needed if sold out; full refund |
| `Reserved → NoShow` (after window) | System cron | No restock; no refund (policy configurable) |

- All transitions in one transaction with `WHERE status = 'Reserved'`.

### 1.6 Atomic pickup confirmation — C2 · **S**

- Single transaction; conditional update; idempotent repeat returns current state.

### 1.7 Verified ratings — S6, U8 · **S**

- Require a `PickedUp` order owned by the user for that bakery; unique `(user_id, order_id)`; UI passes `orderId`; rating prompt appears on the order card.

### 1.8 Schema hardening — C9 · **M**

- pgEnums or `CHECK` constraints for every status/role column.
- Unique: `businesses.owner_user_id`, partial unique on active `orders.pickup_code`.
- Map PG `23505` → 409 in `handleApiError`.
- Pickup code from `crypto.randomInt` (S12); block self-ordering (C13); count only `PickedUp` in impact stats (C12).

---

## 6. Phase 2 — Platform Foundations

**Objective:** make change safe and the system observable and fast.

### 2.1 Testing strategy · **L**

| Layer | Tool | Coverage target |
| --- | --- | --- |
| Domain rules (`rules.ts`) | Vitest | 100% branches |
| Services | Vitest + disposable Postgres (Testcontainers or docker compose) | All state transitions + authorization matrix |
| Concurrency | Vitest with parallel requests | Reservation, pickup, cancel |
| API contract | Validate responses against OpenAPI spec | Every route |
| E2E | Playwright | Register → reserve → pickup → rate; bakery publish → handover |

### 2.2 CI/CD · **M**

```mermaid
flowchart LR
  PR[Pull request] --> L[lint] --> T[typecheck] --> U[unit + service tests] --> E[e2e on preview] --> R[review]
  R --> M[merge main] --> MG[run migrations] --> D[deploy Cloudflare] --> S[smoke test /api/health]
```

- GitHub Actions; preview deployments per PR; required checks.
- Dependabot/Renovate; `npm audit` gate.

### 2.3 Database operations · **M**

- Switch to `drizzle-kit generate` + versioned SQL migrations (Q8); `drizzle.config.ts` reads `DATABASE_URL` (Q9).
- Cloudflare **Hyperdrive** (or a serverless Postgres driver) instead of a long-lived `pg.Pool` (P6).
- Backups + point-in-time recovery; separate staging DB.

### 2.4 Performance · **M**

| Item | Findings | Change |
| --- | --- | --- |
| SQL-side filtering & pagination for packages/businesses | P1, P2, U7 | `WHERE` + `LIMIT/OFFSET` or keyset; aggregate ratings with `AVG`/`COUNT` |
| Indexes | P4 | FKs, `(status, pickup_end_at)`, `businesses(city, status)` |
| Stats | P3 | SQL aggregates + cached 60 s |
| Caching | P7 | `revalidate` for `/bakeries`, stats; keep marketplace dynamic |
| Search | P8 | `AbortController`, ~300 ms debounce; later Postgres full-text (`tsvector`) |
| Images | P9 | `next/image` with a Cloudflare Images loader |

- **Target:** `GET /api/packages` p95 < 200 ms with 10k packages.

### 2.5 Observability · **S–M**

- Structured JSON logger with request ID (Q12); error tracking (e.g. Sentry); uptime check on `/api/health`.
- Business metrics: reservations/day, pickup rate, no-show rate, bags rescued.

### 2.6 Code health · **M**

- Shared `toOrderDTO` / `toPackageDTO` mappers (Q4); `statsService` (Q5).
- Single authorization helper (`requireRole`, `assertOwner`) used by services (Q6).
- Split [business/page.tsx](src/app/business/page.tsx) into focused components (Q7).
- Data fetching via SWR/React Query or server actions — removes `set-state-in-effect` patterns.
- Use Tailwind theme tokens instead of hex literals (Q10); one CO₂ constant (Q11).

---

## 7. Phase 3 — Product Growth

### 3.1 Admin role & back-office · **L**

- New role `Admin`; routes under `/admin`.
- Approve/suspend bakeries (uses existing `Pending`/`Suspended` statuses).
- Set per-bakery commission; view disputes/refunds; moderate ratings.
- Audit log table for every admin action.

### 3.2 Notifications · **M**

| Event | Channel |
| --- | --- |
| Reservation confirmed (with code) | Email + in-app |
| Pickup window starting in 30 min | Email / web push |
| Order cancelled / refunded | Email |
| New order for bakery | Email / push to staff |
| Favorite bakery posted a bag | Web push (opt-in) |

- Queue-based delivery (Cloudflare Queues) so request paths stay fast.

### 3.3 Customer experience · **M**

- Favorites / follow bakeries; "notify me" on sold-out bakeries.
- Map view and distance sorting (store lat/lng on businesses; geocode on register).
- Order detail page with QR code of the pickup code.
- Allergen & dietary tags on packages (gluten-free, vegan, contains nuts).
- Account settings: edit profile, change password, delete account (GDPR).

### 3.4 Bakery experience · **M**

- Recurring packages ("every weekday 19:00–21:00, 5 bags") auto-published by cron.
- Staff accounts (multiple users per bakery) with a handover-only role.
- Quick handover screen: type or scan code → confirm.
- Daily summary: reserved, picked up, no-shows, revenue, commission.

### 3.5 Internationalization · **M** — U1, U2

- Move every UI string to dictionaries (or adopt `next-intl`); locale-aware currency/date formatting.
- `<html lang>` follows locale; language switcher visible to anonymous users.
- Translated emails and error messages (return error codes from the API, translate on the client).

### 3.6 Accessibility · **M** — U4, U5, U9

- Accessible dialog primitive (focus trap, `aria-modal`, Escape) for all modals.
- Keyboard-navigable menus; visible focus styles; colour-contrast audit.
- Route-level `loading.tsx` / `error.tsx`.
- **Target:** WCAG 2.1 AA on browse, reserve, orders, and studio flows; automated axe checks in Playwright.

---

## 8. Phase 4 — Scale & Differentiate

| Initiative | Description | Effort |
| --- | --- | --- |
| **Bakery payouts** | Stripe Connect onboarding; platform keeps commission automatically; payout reports | L |
| **PWA → native app** | Installable PWA with push first; React Native/Expo later sharing DTOs and API | L |
| **Bakery analytics** | Waste trends per weekday, sell-through rate, suggested quantity and price | M |
| **Dynamic pricing** | Optional automatic discount increase as pickup window approaches | M |
| **Charity fallback** | Unsold bags at window end offered to partnered food banks; impact tracked separately | M |
| **Impact reporting** | Verified CO₂ methodology, per-city dashboards, shareable customer badges | S–M |
| **Partner/public API** | API keys, scopes, webhooks for POS integrations (auto-publish surplus from POS) | L |
| **Multi-region** | Additional countries: currency, tax/VAT rules, city lists from data instead of constants | L |
| **Loyalty** | Points per rescued bag, referral codes | M |

---

## 9. Target Architecture (End of Phase 2–3)

```mermaid
flowchart TB
  subgraph Clients
    Web[Next.js Web / PWA]
    Mobile[Mobile app - Phase 4]
    Partner[POS / Partner API clients]
  end

  subgraph Edge["Cloudflare"]
    App[Next.js on Workers<br/>pages + route handlers]
    Cron[Cron Triggers<br/>expiry, no-shows, recurring packages]
    Q[Queues<br/>notifications, webhooks]
    HD[Hyperdrive]
    Img[Cloudflare Images]
  end

  subgraph Core["Application layer"]
    Svc[Services + authorization]
    Dom[Domain rules + state machines]
  end

  PG[(PostgreSQL<br/>migrations, constraints, indexes)]
  Stripe[(Stripe + Connect)]
  Mail[(Email / Push provider)]
  Obs[(Logs, errors, metrics)]

  Web --> App
  Mobile --> App
  Partner --> App
  App --> Svc --> Dom
  Cron --> Svc
  Svc --> HD --> PG
  Svc --> Q --> Mail
  Stripe -- webhooks --> App
  Svc --> Stripe
  App --> Img
  App --> Obs
```

### Target data model changes

| Table | Change |
| --- | --- |
| `users` | `role` enum adds `Admin`, `Staff`; `email_verified_at`; `deleted_at` |
| `businesses` | `lat`, `lng`, `timezone`; commission controlled by admin; unique `owner_user_id` |
| `business_members` *(new)* | user ↔ business with role (Owner/Staff) |
| `packages` | `*_cents` money; `pickup_start_at`/`pickup_end_at`; `Archived` status; allergen tags; `recurrence_id` |
| `orders` | price/time snapshots; statuses `AwaitingPayment`, `Reserved`, `PickedUp`, `Cancelled`, `NoShow`; `cancelled_at`, `cancel_reason` |
| `payments` | `provider`, `provider_intent_id` (unique), `refunded_cents`, webhook event log |
| `ratings` | `order_id` required + unique; `hidden_by_admin` |
| `favorites`, `notifications`, `audit_log`, `recurring_packages` *(new)* | Phase 3 features |

---

## 10. Dependencies Between Work Items

```mermaid
flowchart TD
  A[0.9 Lint green] --> B[2.2 CI pipeline]
  C[2.1 Test harness] --> B
  D[1.8 Schema hardening] --> E[2.3 Versioned migrations]
  E --> F[1.2 Dated pickup windows]
  E --> G[1.3 Money in cents]
  F --> H[Cron expiry / no-shows]
  G --> I[1.4 Real Stripe flow]
  I --> J[1.5 Refunds]
  I --> K[4 Stripe Connect payouts]
  L[1.1 Atomic reservation] --> J
  M[3.1 Admin role] --> N[Commission management]
  M --> O[Rating moderation]
  P[2.4 SQL filtering + lat/lng] --> Q[3.3 Map view]
  R[Queues] --> S[3.2 Notifications]
  S --> T[Favorites alerts]
```

Recommended order inside Phase 1: **2.3 migrations first** (pulled forward from Phase 2), then 1.8 → 1.1 → 1.6 → 1.2 → 1.3 → 1.4 → 1.5 → 1.7.

---

## 11. Success Metrics

| Category | Metric | Target |
| --- | --- | --- |
| Correctness | Oversold orders | 0 (verified by concurrency tests + monitoring) |
| Correctness | Orders marked `Paid` without provider confirmation | 0 |
| Reliability | API 5xx rate | < 0.5% |
| Performance | p95 marketplace load | < 200 ms API, LCP < 2.5 s |
| Quality | Lint / typecheck / tests on `main` | Always green |
| Quality | Service-layer test coverage | ≥ 80% lines |
| Product | Pickup completion rate | ≥ 90% of reservations |
| Product | No-show rate | < 5% |
| Product | Weekly active bakeries | Growth tracked per city |
| Impact | Bags rescued (`PickedUp` only) | Reported monthly with methodology |
| Accessibility | axe violations on core flows | 0 serious/critical |

---

## 12. Risks & Mitigations

| Risk | Mitigation |
| --- | --- |
| Schema migrations on live data (money → cents, text → timestamptz) | Expand–migrate–contract: add new columns, backfill, switch reads, drop old |
| Stripe integration complexity in North Macedonia (availability, currency MKD vs EUR) | Confirm supported markets early; keep Cash-on-pickup as fallback; abstract the gateway interface |
| `pg` on Cloudflare Workers connection limits | Hyperdrive or HTTP-based driver before traffic grows |
| Feature creep before Phase 0–1 completes | Phase exit criteria are gates; no Phase 3 work until Phase 1 exits |
| Single large client pages slow down feature work | Refactor Studio page early in Phase 2 |
| Seeded demo data leaking to production | `ENABLE_DEMO` flag + CI check that production env has it disabled |

---

## 13. Immediate Next Steps (first sprint backlog)

1. 0.1 Require `JWT_SECRET`.
2. 0.2 Stop echoing JWT from `/api/users/me`.
3. 0.4 Bakery-only pickup with required, typed code.
4. 0.5 Never write `Paid` for card without confirmation.
5. 1.1 Conditional `UPDATE … WHERE quantity >= n` reservation.
6. 0.6 `restrict` FK + soft-archive packages.
7. 0.9 Lint green.
8. 2.1 (seed) Vitest setup with first tests: `rules.ts` + reservation concurrency test.
9. 0.3 `ENABLE_DEMO` flag and seed script.
