# ShaadiSetu

ShaadiSetu — *Shaadi ki har zaroorat, ek hi jagah* — is a wedding planning platform that helps Indian couples discover, compare, and book vendors for every aspect of their wedding. Built with Next.js (App Router), TypeScript, Tailwind, Prisma + Postgres.

## Development

```bash
npm install
cp .env.example .env.local        # then edit DATABASE_URL
npm run db:generate               # generate Prisma client (macOS-friendly via with-ca.sh wrapper)
npm run db:migrate                # apply migrations + create dev DB
npm run db:seed                   # seed cities, categories, vendors, etc.
npm run dev                       # http://localhost:3000
npm test                          # unit/component tests
npm run test:int                  # integration tests (hit real DB; require local DATABASE_URL)
npm run e2e                       # Playwright (run `npx playwright install chromium` first)
```

`DATABASE_URL` should point at a local Postgres for development, for example a Docker container (`postgres:16`) bound to `localhost:5432`.

`npm run db:seed` and `npm run db:reset` delete data, so they refuse to run unless the database host is `localhost`, `127.0.0.1`, `::1` or a unix socket.

The macOS `scripts/with-ca.sh` wrapper exists because Prisma's CLI downloads engine binaries over TLS and the system keychain on Apple Silicon needs an explicit CA bundle. CI/Vercel use plain `prisma` directly and don't need it.

## Vendor approval

Vendor signup creates a `pending` account that can see and edit nothing. After checking outside the app that the applicant owns the business:

```bash
npm run vendor:accounts -- list
npm run vendor:accounts -- approve <account-email> <vendor-id>
npm run vendor:accounts -- revoke <account-email>
```

Against a non-local database, `approve` and `revoke` also need `--confirm-host=<database host>`.

### Approving from the browser (/admin/vendors)

The owner can approve without a terminal. Set `ADMIN_EMAILS` (comma-separated, case-insensitive) to the owner's email, sign in at `/account/login` with a normal **user** account (not a vendor account) using that email, then open `/admin/vendors`. Vendor sessions are never admin. If `ADMIN_EMAILS` is unset, or the signed-in user is not on it, `/admin` returns 404. The page is not linked from any public navigation.

Per pending application: approve and link to an existing listing (id or exact name; refused if already linked, refused for sample listings `v1`..`v90` unless the sample checkbox is ticked), approve and create a new listing (not verified, `moderationState = pending`), or reject with an optional reason. Active accounts have a Revoke button. Every action re-checks admin, validates with zod, runs in a transaction and writes an `AdminAuditLog` row. If `RESEND_API_KEY` is set, a best-effort approval email is sent; otherwise nothing is sent. The CLI above still works.

## Architecture

- **Slice A — Vendor Browsing v1** *(shipped)*
  - Listing, profile, compare, enquiry UX, URL-synced filters, localStorage compare tray.
- **Slice B — Real backend** *(current)*
  - All vendor/package/portfolio/review/availability/stats data lives in Postgres via Prisma.
  - `src/lib/queries/` wraps every read; pages call those, never `db.*` directly (except where stated).
  - Enquiries persist to `Enquiry` table; FK violations on `vendorId` map to 400.
  - Compare context stores `{id,name}` previews so `/compare?ids=…` can server-fetch the full profiles in one round trip.
  - Specs: `docs/superpowers/specs/2026-04-28-vendor-browsing-v1-design.md`, `docs/superpowers/specs/2026-04-28-slice-b-real-backend-design.md`.

## Deploy (Vercel)

1. Provision a Postgres database (Neon via Vercel Marketplace recommended) and copy its `DATABASE_URL`.
2. In Vercel project settings, set `DATABASE_URL` for **Production** and **Preview** environments.
3. Push to `main`. The `vercel-build` script runs `prisma generate && prisma migrate deploy && next build`.
4. Do not seed a deployed database: the seed data is sample data and the seed script refuses non-local hosts.
