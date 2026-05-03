# Headly CMS (`custom-cms`)

Headly is a multi-space headless CMS built with Next.js 16 App Router.  
It lets each authenticated user create isolated content spaces, define models and fields, manage entries and assets, and expose content through API-key protected public endpoints.

## Core Features

- Space-first architecture (one CMS project can have many isolated spaces)
- Clerk-based auth with onboarding gate (`/post-auth` -> `/onboarding` -> `/dashboard`)
- Model builder with singleton or collection behavior
- Field builder with typed fields (`TEXT`, `LONG_TEXT`, `RICH_TEXT`, `NUMBER`, `BOOLEAN`, `DATE`, `DATETIME`, `URL`, `EMAIL`, `JSON`, `MEDIA`)
- Entry editor with statuses (`DRAFT`, `UNPUBLISHED`, `PUBLISHED`, `ARCHIVED`)
- Entry duplicate/unpublish/archive actions
- Asset library with Cloudinary upload, rename, and delete
- Per-space API keys for public read access
- Public read API with filters, pagination, CORS, and rate limits
- Next.js 16 `proxy.ts` request protection and API throttling

## Tech Stack

- Next.js `16.2.4` (App Router + Route Handlers + `proxy.ts`)
- React `19.2.4`
- TypeScript
- Clerk (`@clerk/nextjs`, `@clerk/ui`)
- Prisma + PostgreSQL
- Cloudinary
- Tailwind CSS v4 + shadcn/ui

## Requirements

- Node.js `>= 20.9`
- npm (project uses `package-lock.json`)
- PostgreSQL database
- Clerk application keys
- Cloudinary credentials

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create local env file:

```bash
cp .env.example .env
```

PowerShell alternative:

```powershell
Copy-Item .env.example .env
```

3. Fill `.env` with your own keys/secrets.

4. Push Prisma schema to your database:

```bash
npx prisma db push
```

Optional: inspect data with Prisma Studio.

```bash
npx prisma studio
```

5. Start dev server:

```bash
npm run dev
```

App runs at `http://localhost:3000`.

## Environment Variables

Use `.env.example` as the template.

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL`
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL`
- `NEXT_PUBLIC_CLERK_SIGN_IN_FORCE_REDIRECT_URL`
- `NEXT_PUBLIC_CLERK_SIGN_UP_FORCE_REDIRECT_URL`
- `DATABASE_URL`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

## Scripts

- `npm run dev` starts local dev server
- `npm run build` creates production build
- `npm run start` runs production server
- `npm run lint` runs ESLint

`postinstall` runs `prisma generate` automatically.

## Product Flow

1. User signs in/signs up with Clerk.
2. `/post-auth` redirects:
   - existing local user -> `/dashboard`
   - new user -> `/onboarding`
3. Onboarding creates/updates `User` record in PostgreSQL.
4. User creates spaces, models, fields, entries, assets.
5. User creates API keys in **Connect API** panel.
6. Consumer app calls public endpoints with `x-api-key` or bearer token.

## API Overview

Private endpoints require Clerk auth (except `/api/public/*`).

### Space/Model Management (Private)

- `POST /api/onboarding`
- `POST /api/spaces`
- `PATCH /api/spaces/:slug`
- `DELETE /api/spaces/:slug`
- `POST /api/spaces/:slug/models`
- `POST /api/spaces/:slug/models/:modelApiName/fields`
- `PATCH /api/spaces/:slug/models/:modelApiName/fields/:fieldId`
- `DELETE /api/spaces/:slug/models/:modelApiName/fields/:fieldId`
- `POST /api/spaces/:slug/models/:modelApiName/entries`
- `PATCH /api/spaces/:slug/models/:modelApiName/entries/:entryId`
- `DELETE /api/spaces/:slug/models/:modelApiName/entries/:entryId`
- `POST /api/spaces/:slug/models/:modelApiName/entries/:entryId` (duplicate)

### Assets and Keys (Private)

- `GET /api/spaces/:slug/assets`
- `POST /api/spaces/:slug/assets` (multipart file upload)
- `PATCH /api/spaces/:slug/assets/:assetId` (rename)
- `DELETE /api/spaces/:slug/assets/:assetId`
- `GET /api/spaces/:slug/keys`
- `POST /api/spaces/:slug/keys`
- `DELETE /api/spaces/:slug/keys/:keyId`

### Public Content API (API Key Required)

- `GET /api/public/spaces/:slug/models/:modelApiName/entries`
- `GET /api/public/spaces/:slug/models/:modelApiName/entries/:entryRef`

Request auth:

- `x-api-key: <key>`
- or `Authorization: Bearer <key>`

List endpoint query params:

- `status` -> `PUBLISHED` (default), `DRAFT`, `UNPUBLISHED`, `ARCHIVED`, `ALL`
- `limit` -> default `25`, max `100`
- `offset` -> default `0`
- `slug` -> optional exact slug filter

Single endpoint:

- `entryRef` accepts entry id or entry slug
- optional `status` filter same as above

## Rate Limiting Notes

- `proxy.ts` applies API throttling for private and public routes.
- Public entries routes also enforce per-IP + per-key limits.
- Rate-limit store is in-memory (`globalThis` map), so limits are process-local.

## Data Model (Prisma)

Main entities:

- `User`
- `Project` (used as a "space" in UI/API)
- `ContentType` (model)
- `ContentField`
- `ContentEntry`
- `ProjectAsset`
- `ProjectApiKey`

Schema file: `prisma/schema.prisma`.

## Project Structure

```text
app/
  (auth)/                 Clerk sign-in/sign-up routes
  dashboard/              Space dashboard + workspace pages
  api/                    Route handlers (private + public)
components/
  dashboard/              Dashboard UI
  spaces/                 Space workspace UI
  model-workspace/        Model/field/entry sections
lib/
  validations/            zod schemas
  prisma.ts               Prisma client singleton
  projects.ts/models.ts   read models for dashboard/workspace
  entries.ts              entry parsing + status handling
  api-keys.ts             key generation/hash/verification
  rate-limit.ts           in-memory rate limiting helpers
prisma/
  schema.prisma
proxy.ts                  Next.js 16 proxy auth/rate-limit layer
```

## Compatibility Paths

This repo uses **spaces** as the primary UI/API concept, but still keeps project-era compatibility routes:

- `/dashboard/projects/*` redirects to `/dashboard/spaces/*`
- `/api/projects/*` routes exist alongside `/api/spaces/*` aliases

## Troubleshooting

- `401/403` on private APIs: ensure Clerk auth is valid and onboarding is completed.
- Asset upload failures: verify Cloudinary env vars and account permissions.
- Public API `401`: send valid API key in `x-api-key` or bearer auth.
- Prisma errors on startup: verify `DATABASE_URL`, then run `npx prisma db push`.
- Unexpected `429`: check route-specific limits and retry after `Retry-After`.
