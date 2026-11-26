# CrumbSave

CrumbSave is a full-stack food-waste reduction marketplace for surplus bakery products. Customers discover discounted bread, pastries, and sweets; reserve surprise bags; choose a pickup window; and track their orders. Bakery businesses publish surplus packages, manage inventory, review reservations, confirm pickup, and measure rescued food activity.

The application combines a responsive Next.js interface with a PostgreSQL-backed REST API, JWT authentication, role-based access control, Drizzle ORM, Zod validation, and seed data for immediate demonstrations.

## Highlights

- Browse surplus bakery bags with search and filters
- Filter by city, category, and pickup window
- View live marketplace statistics and estimated CO2 avoided
- Register as a Customer or Business user
- Authenticate with JWT cookie or Bearer token
- Reserve inventory with quantity and pickup-window validation
- Pay by cash or card; card payments run through Stripe when configured
- Track active and completed reservations
- Confirm customer pickup and update payment state
- Submit and read bakery ratings
- Manage packages and bakery activity from the Bakery Studio
- Explore and execute API endpoints through an interactive API documentation page
- Switch the interface between English, Macedonian, and Albanian

## Technology Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 App Router |
| UI | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| Database | PostgreSQL |
| ORM | Drizzle ORM and Drizzle Kit |
| Validation | Zod |
| Authentication | JOSE, HS256 JWT, HTTP-only cookie |
| Password Security | bcryptjs |
| Payments | Cash on pickup or Stripe-compatible card flow |
| Fonts | Plus Jakarta Sans and Fraunces |

## Application Features

### Customer Marketplace

Customers can:

- Search packages by title, description, bakery, city, or category
- Filter by supported Macedonian cities
- Browse Bread, Pastry, and Sweets categories
- Select evening or late pickup windows
- Inspect original price, discounted price, and savings percentage
- Reserve available quantity without overselling
- Review pickup codes and order history
- Submit a bakery rating after experience

### Bakery Studio

Business users can:

- Register a bakery
- Publish surplus packages
- Select category and local image presets
- Configure price, discounted price, stock, and pickup window
- Update or remove packages
- Review reserved and picked-up orders
- Confirm pickup verification codes
- Monitor active bags and rescued-bag totals

### Authentication and Roles

CrumbSave supports two application roles:

- `Customer`: browse, reserve, track, and rate
- `Business`: manage bakeries, packages, reservations, and pickup

Authentication accepts:

- An HTTP-only `crumbsave_jwt` cookie
- A Bearer JWT token in the `Authorization` header

Passwords are hashed with bcrypt. Tokens expire after seven days.

## Architecture

The project follows a layered architecture:

```text
src/
├── app/                 Next.js pages and REST route handlers
│   ├── api/             API endpoints
│   └── api-docs/        Interactive API documentation
├── application/         Use cases and application services
├── components/          Reusable React UI and providers
├── domain/              Entities and business rules
├── db/                  PostgreSQL schema and seed data
└── infrastructure/      JWT and payment integrations
```

### Request Flow

```text
UI Component
    -> API Route Handler
    -> Application Service
    -> Zod Validation / Domain Rules
    -> Drizzle ORM
    -> PostgreSQL
    -> HTTP or UI Response
```

## Database Model

The main PostgreSQL entities are:

| Table | Purpose |
| --- | --- |
| `users` | Customer and bakery-owner accounts |
| `businesses` | Registered bakeries and their operating details |
| `packages` | Surplus inventory and pickup windows |
| `orders` | Customer reservations and pickup state |
| `payments` | Cash or card payment records |
| `ratings` | Customer ratings and reviews |

Core domain states include:

- Business: `Active`, `Pending`, `Suspended`
- Package: `Available`, `Sold`, `Expired`
- Pickup: `Reserved`, `PickedUp`, `Cancelled`
- Payment: `Pending`, `Paid`, `Refunded`
- Payment method: `Cash`, `Card`

## REST API

The API is documented with OpenAPI 3.0.3:

- API documentation UI: `http://localhost:3000/api-docs`
- Raw OpenAPI JSON: `http://localhost:3000/api/openapi`
- Health check: `http://localhost:3000/api/health`

Example endpoint groups:

| Area | Routes |
| --- | --- |
| Users | `/api/users/register`, `/api/users/login`, `/api/users/logout`, `/api/users/me` |
| Businesses | `/api/businesses`, `/api/businesses/register`, `/api/businesses/[id]` |
| Packages | `/api/packages`, `/api/packages/[id]` |
| Orders | `/api/orders`, `/api/orders/my`, `/api/orders/[id]/pickup` |
| Ratings | `/api/ratings` |
| Statistics | `/api/stats` |

Protected routes require the session cookie or `Authorization: Bearer <JWT>`.

## Local Installation

### Requirements

- Node.js 22.13 or newer is recommended
- npm
- PostgreSQL 19 or another compatible PostgreSQL server
- A terminal with access to the PostgreSQL service

### 1. Install dependencies

```powershell
npm install
```

### 2. Configure PostgreSQL

The default local configuration is:

```text
Database: app_db
Host: 127.0.0.1
Port: 5432
User: postgres
Password: postgres
```

Create `.env.local` in the project root:

```dotenv
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
JWT_SECRET=replace-with-a-long-random-secret
STRIPE_SECRET_KEY=
```

`STRIPE_SECRET_KEY` is optional. If omitted or not beginning with `sk_`, card orders use the built-in sandbox transaction flow for MVP testing.

### 3. Create the database

Create `app_db` using `psql` or PostgreSQL tooling:

```sql
CREATE DATABASE app_db;
```

Then apply the Drizzle schema:

```powershell
npx drizzle-kit push
```

The application seed process runs on its first relevant database read and inserts demo users, businesses, packages, orders, payments, and ratings when the user table is empty.

### 4. Start development mode

```powershell
npm run dev
```

Open:

- `http://localhost:3000`
- `http://localhost:3000/api-docs`

## Cloudflare Deployment

The project includes OpenNext for Cloudflare and Wrangler configuration.

### Requirements

- A Cloudflare account
- Wrangler authentication: `npx wrangler login`
- An externally accessible PostgreSQL database
- Cloudflare secret variables for production

The local database URL cannot be reached by Cloudflare. Use a hosted PostgreSQL provider or an equivalent public connection string.

Configure production secrets:

```powershell
npx wrangler secret put DATABASE_URL
npx wrangler secret put JWT_SECRET
npx wrangler secret put STRIPE_SECRET_KEY
```

`STRIPE_SECRET_KEY` is optional. Apply the database schema before deploying or point `DATABASE_URL` to a database that already has the CrumbSave schema:

```powershell
npx drizzle-kit push
npm run deploy
```

Local Cloudflare preview:

```powershell
npm run preview
```

The preview runs at `http://127.0.0.1:8787` by default.

Generated `.open-next/`, `.wrangler/`, and `.next/` directories are excluded from source control.

## Production Build

```powershell
npm run typecheck
npm run lint
npm run build
npm start
```

A development server is preferred for local UI and API testing.

## Demo Accounts

The seed data provides two ready-to-use demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| Customer | `ana@crumbsave.app` | `Customer123!` |
| Business | `bakery@crumbsave.app` | `Bakery123!` |

Additional seeded bakery-owner and customer accounts are included. Demo login buttons are available in the interface.

## Localization

The UI supports:

- English
- Macedonian
- Albanian

The locale is stored in `localStorage` under `crumbsave_locale`. The language selector is available in the desktop navbar, account menu, and mobile navigation.

The current localization implementation covers interface labels and primary marketing copy. User-created database content, such as bakery names or package descriptions entered through forms, remains stored exactly as submitted. This prevents duplicate database columns and avoids changing canonical content without an administrator-approved translation workflow.

## Business Rules

Important rules enforced by the application include:

- Package discount price must be lower than the original price
- Pickup end time must be later than pickup start time
- Reservations cannot exceed available package quantity
- Orders require a valid pickup window
- Customer and Business operations are role-protected
- Package updates and deletions require ownership of the package
- Cash payments start in `Pending` state
- Card payments receive a paid sandbox or live provider transaction result
- Pickup confirmation is restricted to the owning reservation flow
- CO2 avoided is calculated as 2.5 kg per rescued bag

## Project Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js in development mode |
| `npm run build` | Create an optimized production build |
| `npm start` | Start the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript validation without emitting files |
| `npx drizzle-kit push` | Apply the Drizzle schema to PostgreSQL |

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Recommended | Secret used to sign and verify JWT tokens |
| `STRIPE_SECRET_KEY` | No | Enables live Stripe payment intents |
| `NODE_ENV` | Framework-managed | Controls secure cookie behavior and development globals |

## Security Notes

- Replace the default JWT secret in deployed environments.
- Use a non-default PostgreSQL password outside local development.
- Restrict PostgreSQL network access to trusted hosts.
- Store Stripe keys only in server-side environment variables.
- Never expose database credentials or payment secrets in source files.
- Add database migrations before production deployments when schema changes are introduced.
- Review API authorization paths before exposing write operations publicly.

## Current Limitations

- Stripe live mode requires a valid server key and external network access
- Seed translation is part of the UI catalog, not separate database translations
- Cart and multi-package checkout are not implemented
- Automated email/SMS pickup notifications are not included
- Production email verification is not included
- The configured Next.js version may require a security upgrade before production deployment

## Project Status

CrumbSave is a functional MVP that demonstrates a complete local marketplace workflow:

```text
Register/Login
    -> Explore surplus packages
    -> Reserve inventory
    -> Choose payment method
    -> Receive pickup code
    -> Confirm pickup
    -> Submit rating
```

It is suitable as a university project, technical MVP, or foundation for a larger food-waste platform.
