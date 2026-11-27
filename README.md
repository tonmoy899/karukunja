# Maison Décor — Home decor eCommerce (Bangladesh)

Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind · next-intl (EN/বাংলা) · PostgreSQL + Prisma · Auth.js · Zod.
Brand name is a placeholder: change it in **Admin → Settings**.

> **Read `PROJECT_STATUS.md` first.** This codebase was written without the ability to install packages or run anything,
> so it has **not been compiled, migrated or tested**. Expect a first-run fix-up pass (see "First run" below).

## Windows one-click
Install Node 20+ and PostgreSQL, create an empty database named `maison`, then double-click **start.bat**. It creates `.env`, installs, migrates, seeds, creates your admin, builds and opens the site. (Never run on Windows by the author — see PROJECT_STATUS.md.)

## Quick start
```bash
cp .env.example .env            # set DATABASE_URL and AUTH_SECRET (openssl rand -base64 32)
npm install
npx prisma migrate dev --name init
# then apply prisma/migrations/extra_constraints.sql (see prisma/migrations/README.md)
npm run db:seed                 # categories, sample products, WELCOME10 coupon, settings
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='at-least-12-chars' npm run admin:create
npm run dev                     # http://localhost:3000/en  and /bn
```
## First run checklist
1. `npm run typecheck` and fix any type errors (most likely: Auth.js beta typings, next-intl `Link` href typing, Prisma JSON types).
2. `npm run build`.
3. `npm test` (unit), then `TEST_DATABASE_URL=... npm test` (DB integration), then `npm run test:e2e`.
4. Walk through: browse → cart → coupon → COD checkout → admin confirm/ship/deliver.

## Architecture
- `src/services/*` business logic (order, inventory, payment adapters, coupon, shipping, cart, catalog, notification outbox). Route handlers and pages stay thin.
- `src/lib/*` db, money (integer poisha), auth, guards (server-side role checks, DB-verified every call), rate limit, validation, storage.
- Money is **integer poisha** everywhere. Never floats.
- Stock policy is documented at the top of `src/services/inventory.ts`.
- Admin APIs: `requireStaff()` / `requireAdmin()` on every handler; `/[locale]/admin` layout also redirects non-staff on the server.
- API note: `PATCH/DELETE /api/products/[slug]` take the product **id** in that segment (Next.js allows one dynamic name per level). Login/logout/session are Auth.js's `/api/auth/*` routes.
