# CrumbSave — Deep-Dive Project Analysis

> Scope: full review of `src/`, configuration, data model, runtime flows, and cross-module relations.
> Verified state at time of writing: `npm run typecheck` passes; `npm run lint` fails (74 problems, mostly from un-ignored build output, plus 6 real source errors). No automated tests exist.

---

## Table of Contents

1. [What the App Is](#1-what-the-app-is)
2. [Technology & Runtime](#2-technology--runtime)
3. [Architecture Overview](#3-architecture-overview)
4. [Layer-by-Layer Breakdown](#4-layer-by-layer-breakdown)
5. [Data Model & Relations](#5-data-model--relations)
6. [State Machines](#6-state-machines)
7. [API Surface → Service → Table Map](#7-api-surface--service--table-map)
8. [Frontend Structure & Relations](#8-frontend-structure--relations)
9. [Key Runtime Flows (Sequence Diagrams)](#9-key-runtime-flows-sequence-diagrams)
10. [Authentication & Authorization Model](#10-authentication--authorization-model)
11. [Findings — Security](#11-findings--security)
12. [Findings — Correctness & Data Integrity](#12-findings--correctness--data-integrity)
13. [Findings — Performance & Scalability](#13-findings--performance--scalability)
14. [Findings — Code Quality, Tooling & DX](#14-findings--code-quality-tooling--dx)
15. [Findings — UX, i18n & Accessibility](#15-findings--ux-i18n--accessibility)
16. [Prioritized Roadmap](#16-prioritized-roadmap)

---

## 1. What the App Is

CrumbSave is a two-sided marketplace for surplus bakery food (North Macedonia focus):

| Actor | Capabilities |
| --- | --- |
| **Anonymous visitor** | Browse packages, filter by city/category/pickup time, view bakeries and ratings, view API docs |
| **Customer** | Reserve bags (Cash/Card), see pickup code, track orders, view personal impact (bags, money, CO₂), rate bakeries |
| **Business** | Register one bakery, publish/edit/delete surplus packages, see incoming orders, confirm pickup handover |

The app is a single Next.js deployment: server-rendered pages + REST route handlers + PostgreSQL. It is designed to also run on Cloudflare Workers via OpenNext.

---

## 2. Technology & Runtime

| Concern | Choice | Where |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19 | [package.json](package.json) |
| Language | TypeScript 5.9 (strict typecheck passes) | [tsconfig.json](tsconfig.json) |
| Styling | Tailwind CSS 4 + hard-coded hex colors | [src/app/globals.css](src/app/globals.css) |
| DB | PostgreSQL via `pg` Pool | [src/db/index.ts](src/db/index.ts) |
| ORM / migrations | Drizzle ORM + `drizzle-kit push` (no migration files) | [drizzle.config.json](drizzle.config.json) |
| Validation | Zod 4 | [src/domain/rules.ts](src/domain/rules.ts) |
| Auth | `jose` HS256 JWT, `bcryptjs` hashing, HTTP-only cookie or Bearer | [src/infrastructure/auth/jwt.ts](src/infrastructure/auth/jwt.ts) |
| Payments | Cash on pickup / Stripe PaymentIntent via raw `fetch` | [src/infrastructure/payments/paymentGateway.ts](src/infrastructure/payments/paymentGateway.ts) |
| Deployment | OpenNext for Cloudflare + Wrangler | [wrangler.jsonc](wrangler.jsonc), [open-next.config.ts](open-next.config.ts) |

Notes:
- `next.config.ts` sets `images.unoptimized: true`, and all images are raw `<img>`.
- `drizzle.config.json` hard-codes `postgres:postgres@127.0.0.1` and ignores `DATABASE_URL`.
- Package name is still `nextjs-postgresql-template`.
- `@types/bcryptjs` is a runtime dependency and redundant (bcryptjs v3 ships types).

---

## 3. Architecture Overview

The project follows a 4-layer "clean architecture" layout. Dependencies point inward, with one practical exception: services depend directly on Drizzle/`db` (no repository abstraction).

```mermaid
flowchart TB
  subgraph Presentation["Presentation (src/app, src/components)"]
    Pages["Server Pages<br/>page.tsx"]
    Clients["Client Components<br/>*Client.tsx, Modals, Navbar"]
    Providers["AuthProvider / LocalizationProvider"]
    Routes["API Route Handlers<br/>src/app/api/**/route.ts"]
    Http["api/_lib/http.ts<br/>requireAuth, handleApiError, cookie"]
  end

  subgraph Application["Application (src/application/services)"]
    US[userService]
    BS[businessService]
    PS[packageService]
    OS[orderService]
    RS[ratingService]
  end

  subgraph Domain["Domain (src/domain)"]
    Ent["entities.ts<br/>enums + DTO types"]
    Rules["rules.ts<br/>Zod schemas, DomainError, helpers"]
  end

  subgraph Infra["Infrastructure"]
    JWT["auth/jwt.ts"]
    Pay["payments/paymentGateway.ts"]
    DB["db/index.ts (pg Pool + Drizzle)"]
    Schema["db/schema.ts"]
    Seed["db/seed.ts (ensureSeedData)"]
  end

  PG[(PostgreSQL)]
  Stripe[(Stripe API)]

  Pages -->|direct call| Application
  Clients -->|fetch /api/*| Routes
  Providers -->|fetch /api/users/*| Routes
  Routes --> Http
  Http --> JWT
  Routes --> Application
  Application --> Rules
  Application --> Ent
  Application --> DB
  Application --> Seed
  US --> JWT
  OS --> Pay
  Pay --> Stripe
  DB --> Schema
  DB --> PG
  Seed --> DB
```

**Two data paths into the services:**
1. **Server pages** (`/`, `/bakeries`, `/bakeries/[id]`) call services directly during SSR and pass DTOs as props to client components.
2. **Client components and pages** (`/orders`, `/business`, modals) call REST routes with `fetch`, which then call the same services.

This is a good separation: business logic exists once, and both SSR and API reuse it.

---

## 4. Layer-by-Layer Breakdown

### 4.1 Domain — [src/domain](src/domain)

| File | Responsibility |
| --- | --- |
| [entities.ts](src/domain/entities.ts) | `as const` enum arrays (`USER_ROLES`, `PACKAGE_STATUSES`, `PICKUP_STATUSES`, …), `SUPPORTED_CITIES` (80+ municipalities), image presets, and DTO interfaces (`SafeUserDTO`, `BusinessSummaryDTO`, `PackageDTO`, `OrderDTO`, `RatingDTO`) |
| [rules.ts](src/domain/rules.ts) | Pure helpers (`parseTimeToMinutes`, `validatePickupWindow`, `calculateDiscountPercent`, `calculateCo2SavedKg`, `generatePickupCode`), all Zod input schemas, and `DomainError(message, statusCode)` |

Observations:
- `DomainError` carries an HTTP status code, so the domain is aware of HTTP semantics. This is pragmatic but couples layers.
- Domain enums exist, but the DB stores them as plain `text`, so the DB doesn't enforce them.
- `formatPickupTimeLabel` always returns `"Today …"`, and that label is **persisted** in `packages.pickup_time`, which means it becomes stale the next day.
- `SUPPORTED_CITIES` exists, but `registerBusinessSchema.city` accepts any string, so the city list is not enforced.

### 4.2 Application — [src/application/services](src/application/services)

| Service | Public functions | Tables touched |
| --- | --- | --- |
| [userService.ts](src/application/services/userService.ts) | `registerUser`, `loginUser`, `getUserProfile` | users, businesses, orders, packages |
| [businessService.ts](src/application/services/businessService.ts) | `registerBusiness`, `listBusinesses`, `getBusinessDetail` | users, businesses, packages, ratings |
| [packageService.ts](src/application/services/packageService.ts) | `createPackage`, `listPackages`, `updatePackage`, `deletePackage` | businesses, packages, ratings |
| [orderService.ts](src/application/services/orderService.ts) | `createOrder`, `getUserOrders`, `getBusinessOrders`, `confirmOrderPickup` | orders, packages, businesses, payments, users |
| [ratingService.ts](src/application/services/ratingService.ts) | `createRating`, **`getPlatformStats`** (misplaced) | ratings, businesses, users, orders, packages |

Shared patterns:
- Every public function starts with `await ensureSeedData()`, which seeds demo data in **any** environment if `users` is empty.
- Input flows as `rawInput: unknown` into `schema.safeParse`, and the first issue becomes a `DomainError(400)`.
- Row → DTO mapping is hand-written and **duplicated** in many places. `OrderDTO` mapping appears 3×, and `PackageDTO` mapping appears 4×.
- Ownership checks are done in services (`biz.ownerUserId !== ownerUserId`), while role checks are done in routes. This split is fragile (see §10).

### 4.3 Infrastructure

| File | Responsibility | Notes |
| --- | --- | --- |
| [db/index.ts](src/db/index.ts) | Creates a `pg.Pool`, caches it on `globalThis` in dev, and exports the Drizzle `db` | Throws on import if `DATABASE_URL` is missing |
| [db/schema.ts](src/db/schema.ts) | 6 tables plus inferred row types | Money is stored as `doublePrecision`, there are no indexes or check constraints, and cascades are aggressive |
| [db/seed.ts](src/db/seed.ts) | Memoized `ensureSeedData()` seeds 7 users, 5 bakeries, packages, orders, payments, and ratings | Uses known passwords (`Customer123!`, `Bakery123!`) |
| [auth/jwt.ts](src/infrastructure/auth/jwt.ts) | Password hashing, JWT sign/verify, and token extraction from header or cookie | Includes a hard-coded fallback secret |
| [payments/paymentGateway.ts](src/infrastructure/payments/paymentGateway.ts) | `processPayment()` handles Cash → `Pending`, and Card → Stripe PaymentIntent or a sandbox result | Card is **always** marked `Paid` |

### 4.4 Presentation — API Routes

All routes share the same pattern:

```ts
export const dynamic = "force-dynamic";
export async function VERB(req) {
  try {
    const authUser = await requireAuth(req);   // protected routes only
    if (authUser.role !== "Business") throw new DomainError(..., 403); // some routes
    const body = await req.json();
    const result = await someService(authUser.userId, body);
    return NextResponse.json({ result }, { status });
  } catch (e) { return handleApiError(e); }
}
```

[api/_lib/http.ts](src/app/api/_lib/http.ts) provides:
- `handleApiError`: converts `DomainError` to `{error}` with its status code; any other error becomes a logged 500.
- `requireAuth`: returns a JWT payload or throws a 401 error.
- `attachAuthCookie`: sets an `httpOnly`, `SameSite=Lax` cookie that is `Secure` only in production and expires after 7 days.

Gap: malformed JSON makes `req.json()` throw a `SyntaxError`, and that is returned as **500** instead of 400.

### 4.5 Presentation — Pages & Components

See §8.

---

## 5. Data Model & Relations

### 5.1 ER Diagram

```mermaid
erDiagram
  USERS ||--o| BUSINESSES : "owns (1 intended, not enforced)"
  USERS ||--o{ ORDERS : places
  USERS ||--o{ RATINGS : writes
  BUSINESSES ||--o{ PACKAGES : publishes
  BUSINESSES ||--o{ ORDERS : receives
  BUSINESSES ||--o{ RATINGS : "is rated"
  PACKAGES ||--o{ ORDERS : "reserved via"
  ORDERS ||--|| PAYMENTS : "has (unique order_id)"
  ORDERS |o--o{ RATINGS : "optional link (set null)"

  USERS {
    serial id PK
    text name
    text email UK
    text role "Customer|Business (text)"
    text password_hash
    text phone
    text city
    timestamp created_at
  }
  BUSINESSES {
    serial id PK
    int owner_user_id FK "cascade"
    text name
    text city
    text address
    text contact
    text working_hours
    float commission_rate "set by business itself"
    text status "Active|Pending|Suspended (unused)"
    text description
    text image_url
    timestamp created_at
  }
  PACKAGES {
    serial id PK
    int business_id FK "cascade"
    text title
    text category
    float price
    float discount_price
    text pickup_start "HH:MM, no date"
    text pickup_end "HH:MM, no date"
    text pickup_time "persisted 'Today ...' label"
    int quantity
    int initial_quantity
    text status
    text image_url
  }
  ORDERS {
    serial id PK
    int user_id FK "cascade"
    int package_id FK "cascade!"
    int business_id FK "cascade (denormalized)"
    int quantity
    float total_price
    text pickup_code "not unique"
    text pickup_status
    timestamp picked_up_at
  }
  PAYMENTS {
    serial id PK
    int order_id FK,UK "cascade"
    text method
    text status
    float amount
    text transaction_id
  }
  RATINGS {
    serial id PK
    int user_id FK "cascade"
    int business_id FK "cascade"
    int order_id FK "set null, never sent by UI"
    int stars
    text comment
  }
```

### 5.2 Relation Notes and Risks

| Relation | Issue |
| --- | --- |
| `users → businesses` | The app logic assumes one bakery per owner, but there is **no unique index** on `owner_user_id`. Two concurrent register calls can both pass the `existing` check. |
| `packages → orders` with `onDelete: cascade` | **Deleting a package deletes all its orders and, by cascade, payments.** A bakery can erase customers' order and payment history through `DELETE /api/packages/:id`. |
| `orders.business_id` | This is denormalized from `packages.business_id`. Nothing guarantees consistency, but it is acceptable because it is only set at insert. |
| `orders` vs `packages` pricing | Orders store `total_price`, but `originalTotalPrice` in DTOs is recomputed from the **current** `packages.price`. If a package is edited, historical "savings" change. The same problem affects `pickupTime`. |
| `ratings.order_id` | It is optional and never sent by the UI, and the service does not validate it when it is present. Ratings are therefore decoupled from real purchases. |
| `users` cascade | Deleting a user deletes their bakery, packages, every order on those packages (including other customers' orders), payments, and ratings. |
| Enum-like columns | Values are stored as `text` without `CHECK` constraints or pgEnums, so any string can be stored. |
| Indexes | There are none besides PK/unique. Hot filters include `packages.business_id`, `packages.status`, `orders.user_id`, `orders.business_id`, `ratings.business_id`, and `businesses.owner_user_id`. |

---

## 6. State Machines

### 6.1 Package

```mermaid
stateDiagram-v2
  [*] --> Available : createPackage
  Available --> Sold : createOrder (qty reaches 0) / updatePackage qty=0
  Sold --> Available : updatePackage qty>0 (status not sent)
  Available --> Expired : updatePackage status=Expired (manual only)
  Expired --> Available : updatePackage status=Available
  Available --> [*] : deletePackage (cascades orders!)
  Sold --> [*] : deletePackage
  Expired --> [*] : deletePackage
```

- **There is no automatic expiry.** Packages that are past their pickup window remain `Available` indefinitely, because no date is stored.

### 6.2 Order / Pickup

```mermaid
stateDiagram-v2
  [*] --> Reserved : createOrder
  Reserved --> PickedUp : confirmOrderPickup (customer OR bakery)
  Reserved --> Cancelled : (no code path exists)
  PickedUp --> [*]
```

- The `Cancelled` state is declared and checked, but **no endpoint can reach it**.
- Stock is never returned to a package, because there is no cancellation or no-show handling.

### 6.3 Payment

```mermaid
stateDiagram-v2
  [*] --> Pending : Cash order
  [*] --> Paid : Card order (always, even if Stripe fails)
  Pending --> Paid : confirmOrderPickup
  Paid --> Refunded : (no code path exists)
```

---

## 7. API Surface → Service → Table Map

| Method & Path | Auth | Route guard | Service | Tables (R/W) |
| --- | --- | --- | --- | --- |
| `GET /api/health` | — | — | inline `select 1` | — |
| `GET /api/openapi` | — | — | static spec | — |
| `POST /api/users/register` | — | — | `registerUser` | users (R/W) → sets cookie |
| `POST /api/users/login` | — | — | `loginUser` | users (R) → sets cookie |
| `POST /api/users/logout` | — | — | inline cookie clear | — |
| `GET /api/users/me` | ✔ | — | `getUserProfile` | users, businesses, orders, packages (R) — **returns raw JWT** |
| `GET /api/businesses` | — | — | `listBusinesses` | businesses, ratings, packages (R, full scans) |
| `GET /api/businesses/:id` | — | — | `getBusinessDetail` | businesses, ratings, users, packages (R) |
| `POST /api/businesses/register` | ✔ | role checked **in service via DB** | `registerBusiness` | users (R), businesses (R/W) |
| `GET /api/packages` | — | — | `listPackages` | packages, businesses, ratings (R, full scans, JS filtering) |
| `POST /api/packages` | ✔ | `role === Business` (JWT claim) | `createPackage` | businesses (R), packages (W) |
| `PUT /api/packages/:id` | ✔ | `role === Business` + owner check | `updatePackage` | packages, businesses (R/W) |
| `DELETE /api/packages/:id` | ✔ | `role === Business` + owner check | `deletePackage` | packages (W) → cascades orders, payments |
| `POST /api/orders` | ✔ | any role (a Business can order from itself) | `createOrder` | packages (R/W), businesses (R), orders (W), payments (W) — in tx |
| `GET /api/orders/my` | ✔ | `scope=business` requires Business | `getUserOrders` / `getBusinessOrders` | orders, packages, businesses, users, payments (R) |
| `PUT /api/orders/:id/pickup` | ✔ | order owner **or** bakery owner | `confirmOrderPickup` | orders, payments (W) — **not in tx** |
| `POST /api/ratings` | ✔ | any authenticated user | `createRating` | businesses, users (R), ratings (W) |
| `GET /api/stats` | — | — | `getPlatformStats` (in ratingService) | orders, businesses, packages (R, full scans) |

---

## 8. Frontend Structure & Relations

### 8.1 Component Tree

```mermaid
flowchart TB
  Layout["app/layout.tsx (server)"]
  Loc["LocalizationProvider (client)"]
  Auth["AuthProvider (client)"]
  Nav[Navbar]
  Modal[AuthModal]

  Layout --> Loc --> Auth
  Auth --> Nav
  Auth --> Main["main → page"]
  Auth --> Modal

  Main --> Home["/ page.tsx (server)"] --> MC[MarketplaceClient]
  MC --> PC1[PackageCard] 
  MC --> RM1[ReserveModal]

  Main --> Bak["/bakeries page.tsx (server)"] --> BC[BakeriesClient]
  Main --> BakId["/bakeries/[id] page.tsx (server)"] --> BDC[BakeryDetailClient]
  BDC --> PC2[PackageCard]
  BDC --> RM2[ReserveModal]

  Main --> Orders["/orders page.tsx (client)"]
  Main --> Studio["/business page.tsx (client, ~1000 lines)"]
  Main --> Docs["/api-docs page.tsx (client)"]
```

### 8.2 Client → API Relations

| Component / Page | Calls |
| --- | --- |
| [AuthProvider.tsx](src/components/AuthProvider.tsx) | `GET /api/users/me` (on mount + `refreshSession`), `POST /api/users/login` (demo), `POST /api/users/logout` |
| [AuthModal.tsx](src/components/AuthModal.tsx) | `POST /api/users/login` / `POST /api/users/register` |
| [MarketplaceClient.tsx](src/components/MarketplaceClient.tsx) | `GET /api/packages?…` (180 ms debounce, no abort), `GET /api/stats` |
| [ReserveModal.tsx](src/components/ReserveModal.tsx) | `POST /api/orders` |
| [BakeryDetailClient.tsx](src/components/BakeryDetailClient.tsx) | `GET /api/businesses/:id`, `POST /api/ratings` |
| [orders/page.tsx](src/app/orders/page.tsx) | `GET /api/orders/my`, `PUT /api/orders/:id/pickup` (**customer self-confirms with own code**) |
| [business/page.tsx](src/app/business/page.tsx) | `GET /api/packages?businessId&includeAll`, `GET /api/orders/my?scope=business`, `POST /api/businesses/register`, `POST/PUT/DELETE /api/packages`, `PUT /api/orders/:id/pickup` (**sends code from DTO, not from customer**) |
| [api-docs/page.tsx](src/app/api-docs/page.tsx) | Any endpoint, using the Bearer token pre-filled from `AuthProvider.token` |

### 8.3 Shared Client State

- **`AuthProvider`** stores `user`, `business`, `impact`, `token`, `loading`, and auth modal state, plus `quickDemoLogin(role)` with **hard-coded demo credentials in the client bundle**.
- **`LocalizationProvider`** handles locale `en | mk | sq`, persists it to `localStorage`, and exposes `t(key)`. Only about 50 keys are translated, and most page text is hard-coded English.
- There is no data-fetching library; each page manages `loading/error` with `useState` + `useEffect`, which triggers the React 19 `set-state-in-effect` lint errors.

---

## 9. Key Runtime Flows (Sequence Diagrams)

### 9.1 Reserve a Bag

```mermaid
sequenceDiagram
  actor C as Customer
  participant RM as ReserveModal
  participant R as POST /api/orders
  participant OS as orderService.createOrder
  participant PG as PostgreSQL
  participant PAY as paymentGateway
  participant S as Stripe

  C->>RM: choose qty + Cash/Card, confirm
  RM->>R: fetch {packageId, quantity, paymentMethod}
  R->>R: requireAuth (cookie/Bearer)
  R->>OS: createOrder(userId, body)
  OS->>OS: ensureSeedData + Zod parse
  OS->>PG: BEGIN
  OS->>PG: SELECT package JOIN business (no FOR UPDATE)
  OS->>OS: check status / qty / window
  OS->>PG: UPDATE packages SET quantity = <computed in JS>
  OS->>PG: INSERT orders
  OS->>PAY: processPayment (inside open tx)
  alt Card + STRIPE_SECRET_KEY
    PAY->>S: POST /v1/payment_intents
    S-->>PAY: intent (unconfirmed)
  end
  PAY-->>OS: status Paid (Card) / Pending (Cash)
  OS->>PG: INSERT payments
  OS->>PG: COMMIT
  OS-->>R: OrderDTO
  R-->>RM: 201 {order}
  RM->>RM: show pickup code; refreshSession()
```

Problems in this flow:
1. **Lost update / overselling:** Under READ COMMITTED, two concurrent transactions can read `quantity = 1` and both write `0`. There is no row lock and no `WHERE quantity >= n` guard ([orderService.ts](src/application/services/orderService.ts#L70-L75)).
2. **External HTTP call inside a DB transaction** ([orderService.ts](src/application/services/orderService.ts#L93)) holds a pool connection during network latency. If the commit then fails, Stripe has an intent with no corresponding order.
3. **Card is marked `Paid` without confirmation.** Creating a PaymentIntent does not charge anything, and **any Stripe failure or a missing key silently falls back to "Paid"** ([paymentGateway.ts](src/infrastructure/payments/paymentGateway.ts#L63-L68)).
4. `cardLast4` is accepted by the schema but ignored.
5. Ordering does not check `businesses.status`, so suspended bakeries can still sell.

### 9.2 Confirm Pickup

```mermaid
sequenceDiagram
  actor A as Customer or Bakery
  participant R as PUT /api/orders/:id/pickup
  participant OS as confirmOrderPickup
  participant PG as PostgreSQL

  A->>R: {pickupCode?} (UI sends the code it already has)
  R->>OS: (userId, role, orderId, body)
  OS->>PG: SELECT order+package+business+payment
  OS->>OS: allow if order owner OR bakery owner
  OS->>OS: if code provided, compare (optional!)
  OS->>PG: UPDATE orders SET PickedUp (no status guard)
  OS->>PG: UPDATE payments SET Paid (separate statement, no tx)
  OS-->>A: OrderDTO
```

Problems in this flow:
- **The customer can mark their own order picked up and their cash payment as `Paid`** ([orderService.ts](src/application/services/orderService.ts#L289)). The UI exposes this action on [orders/page.tsx](src/app/orders/page.tsx#L58).
- **The pickup code is optional, and the bakery UI sends the code from the DTO**, so verification provides no protection.
- Order and payment updates are not wrapped in a transaction and are not conditional (`WHERE pickup_status = 'Reserved'`), so double submission can race.

### 9.3 Session Bootstrap

```mermaid
sequenceDiagram
  participant B as Browser
  participant AP as AuthProvider
  participant ME as GET /api/users/me
  participant US as getUserProfile

  B->>AP: mount
  AP->>ME: fetch (cookie sent automatically)
  ME->>US: profile + business + impact
  ME-->>AP: {user, business, impact, token}
  AP->>AP: setToken(token) — httpOnly cookie value now in JS memory
```

---

## 10. Authentication & Authorization Model

```mermaid
flowchart LR
  Req[Request] --> Tok{"Authorization: Bearer?"}
  Tok -- yes --> V[jwtVerify HS256]
  Tok -- no --> Ck{crumbsave_jwt cookie?}
  Ck -- yes --> V
  Ck -- no --> Anon[anonymous]
  V -- ok --> P["payload {userId,email,role,name}"]
  V -- fail --> Anon
  P --> RG["Route role guard (JWT claim)"]
  RG --> SG["Service ownership guard (DB)"]
```

| Aspect | Current behavior | Risk |
| --- | --- | --- |
| Secret | `process.env.JWT_SECRET \|\| "crumbsave-food-waste-reduction-jwt-secret-key-2026"` ([jwt.ts](src/infrastructure/auth/jwt.ts#L9)) | Anyone with the source can forge any user and role token if the environment variable is missing |
| Token lifetime | 7 days, stateless | No revocation; logout only clears the cookie |
| Role source | JWT claim, not DB (except `registerBusiness`) | Role changes or bans are not reflected for up to 7 days |
| httpOnly cookie | Set correctly, but **`/api/users/me` echoes the token back** ([me/route.ts](src/app/api/users/me/route.ts#L13)) | Any XSS can steal the token, which defeats `httpOnly` |
| CSRF | Relies solely on `SameSite=Lax` | Acceptable for modern browsers; add an `Origin` check for defense in depth |
| Logout cookie | Missing the `secure` flag | Minor inconsistency |
| Registration | Any user can self-select `Business`; bakery is set `Active` immediately; the bakery sets its **own commission rate (0–50%)** | No approval workflow, and a business can choose 0% commission |
| Brute force | No rate limit on login/register; password min 6 chars | Credential stuffing risk |
| Demo accounts | Seeded with known passwords in any environment whose `users` table is empty; credentials are shipped in client JS | Production takeover if the database starts empty |

---

## 11. Findings — Security

| # | Severity | Finding | Location | Fix |
| --- | --- | --- | --- | --- |
| S1 | **Critical** | Hard-coded JWT secret fallback | [jwt.ts](src/infrastructure/auth/jwt.ts#L9) | Fail fast if `JWT_SECRET` is missing or shorter than 32 bytes |
| S2 | **Critical** | Card orders are marked `Paid` even when Stripe is unset or fails, and an unconfirmed PaymentIntent is treated as paid | [paymentGateway.ts](src/infrastructure/payments/paymentGateway.ts) | Use Stripe Checkout/Elements → confirm client-side → webhook sets `Paid`; never default to `Paid` |
| S3 | **High** | Customer can self-confirm pickup and mark cash `Paid`; pickup code is optional and auto-filled | [orderService.ts](src/application/services/orderService.ts#L289), [orders/page.tsx](src/app/orders/page.tsx#L58) | Only the bakery owner may confirm, the code must be required, and the bakery must type the code |
| S4 | **High** | Demo users with known passwords are auto-seeded in any environment, and credentials exist in the client bundle | [seed.ts](src/db/seed.ts#L15), [AuthProvider.tsx](src/components/AuthProvider.tsx#L114) | Gate behind `ENABLE_DEMO=true`; move seeding to a CLI script |
| S5 | **High** | `/api/users/me` returns the httpOnly JWT to JavaScript | [me/route.ts](src/app/api/users/me/route.ts#L13) | Remove `token`; have API docs paste a token manually or use the cookie |
| S6 | Medium | Ratings are unrestricted: there is no purchase check, no duplicate check, and `orderId` is not validated against user or business | [ratingService.ts](src/application/services/ratingService.ts) | Require a `PickedUp` order owned by the user for that business, plus a unique `(user_id, order_id)` |
| S7 | Medium | A bakery can delete a package and cascade-delete customer orders and payments | [schema.ts](src/db/schema.ts#L65) | Use `onDelete: "restrict"` with soft delete (`status = 'Archived'`) |
| S8 | Medium | Business controls its own `commissionRate` | [rules.ts](src/domain/rules.ts#L66) | Remove from input; make it platform-controlled |
| S9 | Medium | `businesses.status` is ignored, so suspended bakeries remain listed and orderable | services | Filter and guard on `status = 'Active'` |
| S10 | Medium | No rate limiting on auth or order endpoints | routes | Add a limiter, for example Cloudflare rules or an Upstash/KV token bucket |
| S11 | Low | `imageUrl` accepts arbitrary strings, which can point to external tracking URLs | rules.ts | Whitelist presets or validate same-origin paths |
| S12 | Low | Pickup code uses `Math.random`, has about 1M space, and is not unique | [rules.ts](src/domain/rules.ts#L37) | Use `crypto.randomInt` and a unique partial index on active orders |
| S13 | Low | No security headers (CSP, frame-ancestors, etc.) | next.config.ts | Add `headers()` config |

---

## 12. Findings — Correctness & Data Integrity

| # | Finding | Location | Fix |
| --- | --- | --- | --- |
| C1 | **Overselling race:** read-then-write stock without a lock | [orderService.ts](src/application/services/orderService.ts#L34-L75) | `UPDATE packages SET quantity = quantity - $n WHERE id = $id AND quantity >= $n AND status = 'Available' RETURNING *`; if 0 rows are updated, return 409 |
| C2 | Pickup confirmation is non-atomic and unguarded | [orderService.ts](src/application/services/orderService.ts#L315-L335) | Wrap in a transaction with `WHERE pickup_status = 'Reserved'` |
| C3 | Stripe call inside a DB transaction | [orderService.ts](src/application/services/orderService.ts#L93) | Reserve in tx → commit → create intent → webhook updates payment |
| C4 | No cancellation, no-show handling, or refund flow; stock never returns | — | Add `POST /api/orders/:id/cancel` with restock in tx and a refund for Card payments |
| C5 | Pickup windows have **no date**; `"Today …"` label is persisted; no automatic expiry | [rules.ts](src/domain/rules.ts), [schema.ts](src/db/schema.ts) | Store `pickup_start_at`/`pickup_end_at` as `timestamptz`; compute the label in the UI; expire through a query filter or cron |
| C6 | No timezone handling (server UTC vs. Europe/Skopje) | — | Store UTC and render in `Europe/Skopje` |
| C7 | Money in `doublePrecision` | [schema.ts](src/db/schema.ts) | Use integer cents or `numeric(10,2)` |
| C8 | Historical order values are recomputed from current package price and pickup time | [orderService.ts](src/application/services/orderService.ts) | Snapshot `unit_price`, `original_unit_price`, and pickup window on the order |
| C9 | `registerBusiness` and `registerUser` have check-then-insert races; DB unique violations surface as 500 | services | Add a unique index on `businesses.owner_user_id`; map PG error `23505` → 409 |
| C10 | Malformed JSON → 500 | all `req.json()` routes | Catch `SyntaxError` in `handleApiError` → 400 |
| C11 | `businessId=abc` → `NaN` → filter silently ignored, so all packages are returned | [packages/route.ts](src/app/api/packages/route.ts#L22) | Validate query params with Zod |
| C12 | Stats and impact count `Reserved` orders as "rescued" | [ratingService.ts](src/application/services/ratingService.ts#L79), [userService.ts](src/application/services/userService.ts) | Count only `PickedUp` |
| C13 | A Business account can order its own packages | `createOrder` | Block `biz.ownerUserId === userId` |
| C14 | `updatePackage` lets status go to `Available` with quantity 0 if explicitly sent and the quantity path is skipped | [packageService.ts](src/application/services/packageService.ts) | Derive status from quantity after the explicit status is applied |
| C15 | `includeAll=true` is public, exposing sold and expired inventory of any bakery | [packages/route.ts](src/app/api/packages/route.ts) | Honor only for the owning Business |

---

## 13. Findings — Performance & Scalability

| # | Finding | Location | Fix |
| --- | --- | --- | --- |
| P1 | `listPackages` loads **all** packages, businesses, and ratings, then filters in JS | [packageService.ts](src/application/services/packageService.ts#L110-L190) | Push `WHERE` clauses to SQL, use an aggregate `avg(stars)` subquery, and paginate |
| P2 | `listBusinesses` performs full scans and O(B×(R+P)) in-memory filtering | [businessService.ts](src/application/services/businessService.ts#L95-L150) | Use `GROUP BY` with `LEFT JOIN` aggregates |
| P3 | `getPlatformStats` scans 3 full tables on every home page render | [ratingService.ts](src/application/services/ratingService.ts) | Use `SUM`/`COUNT` SQL, cache 30–60 s (`unstable_cache` / `revalidate`) |
| P4 | No indexes | [schema.ts](src/db/schema.ts) | Index FK columns plus `(status, quantity)` on packages |
| P5 | `ensureSeedData()` runs a `COUNT(*)` on cold start per instance (every Worker isolate) | [seed.ts](src/db/seed.ts) | Move to a one-off script |
| P6 | `pg.Pool` on Cloudflare Workers: pools don't persist across isolates and TCP connections are expensive | [db/index.ts](src/db/index.ts) | Use Cloudflare Hyperdrive, or a serverless driver (Neon/`postgres.js`) per request |
| P7 | All pages are `force-dynamic`, with no caching even for public catalog data | pages/routes | Use short `revalidate` for `/bakeries` and stats |
| P8 | Marketplace search issues a request per keystroke after 180 ms, without `AbortController`, so stale responses can overwrite newer ones | [MarketplaceClient.tsx](src/components/MarketplaceClient.tsx) | Abort the previous fetch and increase the debounce to about 300 ms |
| P9 | Raw `<img>` with `images.unoptimized: true` | components | Use `next/image` (or Cloudflare Images loader) |

---

## 14. Findings — Code Quality, Tooling & DX

| # | Finding | Fix |
| --- | --- | --- |
| Q1 | **ESLint fails** because `.open-next/**` and `.wrangler/**` are not ignored | Add them to `globalIgnores` in [eslint.config.mjs](eslint.config.mjs) |
| Q2 | Six real lint errors: `set-state-in-effect` in AuthProvider, AuthModal, LocalizationProvider, orders page, and business page; JSX inside `try/catch` in [bakeries/[id]/page.tsx](src/app/bakeries/[id]/page.tsx) | Use a data-fetching pattern (`use()`/SWR/React Query) or call from event handlers; move the `try` around only `getBusinessDetail` |
| Q3 | **No tests** at all | Add Vitest for `rules.ts` and services (with a test DB) plus Playwright for reserve → pickup |
| Q4 | DTO mapping is duplicated (OrderDTO 3×, PackageDTO 4×) | Add `toOrderDTO` and `toPackageDTO` mappers |
| Q5 | `getPlatformStats` lives in `ratingService` | Move to a `statsService` |
| Q6 | Role checks are split between routes (JWT) and services (DB) | Move all authorization into services, or add `requireRole()` in `http.ts` |
| Q7 | [business/page.tsx](src/app/business/page.tsx) is about 1000 lines with forms, tables, and modals in one client file | Split into `BusinessRegisterForm`, `PackageTable`, `PackageModal`, and `IncomingOrders` |
| Q8 | No migrations (`drizzle-kit push` only) | Use `drizzle-kit generate` + `migrate`, and commit SQL |
| Q9 | `drizzle.config.json` hard-codes credentials | Use `drizzle.config.ts` reading `DATABASE_URL` |
| Q10 | Hex colors are repeated in hundreds of class names even though `@theme` tokens exist | Use `bg-forest`, `text-muted`, etc. |
| Q11 | CO₂ factor `2.5` is duplicated in [ReserveModal.tsx](src/components/ReserveModal.tsx#L101) instead of using `calculateCo2SavedKg` | Import a shared constant |
| Q12 | No structured logging or request IDs; only `console.error` | Add a small logger and correlation ID |
| Q13 | Package name `nextjs-postgresql-template`; stale "baseline" comment in stats | Clean up |

---

## 15. Findings — UX, i18n & Accessibility

| # | Finding | Fix |
| --- | --- | --- |
| U1 | i18n covers about 50 keys; most of the UI (orders, studio, modals, API docs, footer) is hard-coded English; `<html lang="en">` is fixed | Move all strings to dictionaries; set `lang` from locale; consider `next-intl` |
| U2 | The language selector is only inside the logged-in user dropdown, so anonymous users can't switch language on desktop | Move it to the navbar |
| U3 | The demo-switch button is shown to all users in production | Gate by environment |
| U4 | Modals lack focus trap, `role="dialog"`, `aria-modal`, and Escape-to-close | Add an accessible dialog primitive |
| U5 | Dropdown backdrop is a `div` with `onClick` and no keyboard handling | Use button semantics or a headless menu |
| U6 | No pickup reminder, map, or directions; pickup time shows "Today" even for old orders | Store dates, add a map link and notification email |
| U7 | No pagination or infinite scroll | Add with P1 |
| U8 | Rating form is shown to everyone, not just verified buyers | Show only after a `PickedUp` order |
| U9 | No error boundaries (`error.tsx`) or `loading.tsx` per route | Add route-level files |

---

## 16. Prioritized Roadmap

```mermaid
flowchart LR
  subgraph P0["P0 — Must fix before real users"]
    A1[S1 JWT secret required]
    A2[S2 Real payment confirmation]
    A3[C1 Atomic stock decrement]
    A4[S3 Bakery-only pickup + required code]
    A5[S4 Demo seed behind flag]
    A6[S5 Stop echoing JWT]
    A7[S7 Restrict package delete cascade]
  end
  subgraph P1["P1 — Integrity"]
    B1[C2/C3 Transactions & payment outside tx]
    B2[C4 Cancel / no-show / refund]
    B3[C5/C6 Dated pickup windows + expiry]
    B4[C7/C8 Money as cents + order snapshots]
    B5[S6 Verified ratings]
    B6[Unique indexes + pg error mapping]
  end
  subgraph P2["P2 — Scale & quality"]
    D1[P1-P4 SQL filtering, aggregates, indexes]
    D2[P6 Hyperdrive / serverless driver]
    D3[Q1-Q3 Lint clean + tests]
    D4[Q4/Q7 Mappers + split Studio page]
    D5[Q8 Real migrations]
  end
  subgraph P3["P3 — Product polish"]
    E1[U1/U2 Full i18n]
    E2[U4/U5 Accessibility]
    E3[Admin role: approve bakeries, set commission]
    E4[Notifications, maps, favorites]
  end
  P0 --> P1 --> P2 --> P3
```

### Strengths to Preserve

- A clear layered structure, with a single source of business logic shared by SSR and the REST API.
- Zod validation on every write path, with a consistent `DomainError` → HTTP mapping.
- Order creation already uses a transaction, and only needs a conditional update to be race-safe.
- Typed DTOs decouple DB rows from UI.
- Interactive API docs plus an OpenAPI spec are good developer experience for a marketplace with potential partner integrations.
- `typecheck` is clean.
