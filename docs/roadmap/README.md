# Roadmap — Digital Business Profile Platform

## What we're building

We are pivoting this repo (`quickfolio`) from a generic authenticated file-upload demo into a **digital business profile product**.

Every business gets **one shareable page** at `yoursite.com/[slug]` containing everything a customer needs:

- Business information (name, tagline, description, category)
- Contact details (phone, email, website)
- WhatsApp (tap-to-chat)
- Directions (Google Maps link)
- Social media links
- Menu (images in MVP, structured items later)

That one link works everywhere — Google Business Profile, Instagram bio, Facebook, WhatsApp, business cards, flyers, table tents, takeaway packaging, email signatures. Customers who discover the business **online** (not just via QR) get everything from a single link.

## Why this beats a plain QR menu

Most QR-menu products only display menu images. This product becomes the business's **digital profile** — a foundation we can grow into ordering, payments, loyalty, and POS without a redesign.

## Foundation we reuse (do NOT rebuild)

The existing auth and media-upload logic is solid and is the base we build on:

| Concern | Reuse | File |
|---|---|---|
| Auth (server) | Better Auth + Prisma adapter, email/password | `lib/auth.ts` |
| Auth (client) | `signIn/signUp/useSession/signOut` | `lib/auth-client.ts` |
| Auth route | catch-all handler | `app/api/auth/[...all]/route.ts` |
| Session (server) | `auth.api.getSession({ headers })` | `app/api/uploads/[id]/route.ts` |
| Upload pipeline | `mediaUploader`, `onUploadComplete` → DB | `app/api/uploadthing/core.ts` |
| Upload client | `useUploadThing`, `react-dropzone` | `lib/uploadthing.ts` |
| Upload delete | `UTApi().deleteFiles(fileKey)` | `app/api/uploads/[id]/route.ts` |
| UI kit | shadcn (base-ui) + Tailwind v4 + oklch tokens | `components/ui/*`, `app/globals.css` |
| DB | Prisma + Postgres (docker-compose) | `prisma/schema.prisma`, `lib/prisma.ts` |

## Tech stack

- **Frontend:** Next.js 15 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, shadcn/ui (base-ui)
- **Backend:** Node.js, Prisma, PostgreSQL (docker-compose locally; Neon in prod)
- **Storage:** UploadThing (kept from the current stack; Cloudinary/S3 optional future)
- **Auth:** Better Auth (email/password)
- **Deployment:** Vercel

## Roles & access model

There are **two types of users**:

- **Super-admin** — platform operator. Can **create businesses** and **create admins** for each business (a business can have **multiple admins**). Manages everything.
- **Admin** — belongs to a business. Can **edit their own business's details** (info + menu images). Cannot create businesses or other businesses' data.

There is **no open self-signup** for business owners. The super-admin bootstraps businesses and their admins; admins simply log in and manage the business they're assigned to.

## Locked-in decisions

- Public URL: `yoursite.com/[slug]` (root-level, with a reserved-words guard)
- Storage: **keep UploadThing**
- MVP menu: **image-only** (structured items land in Phase 2)
- Auth: role-based (**super-admin** vs **admin**); business is created by a super-admin and can have **multiple admins**
- Scope: **Free plan only** for now (no billing / Pro-only features)

## Phases

| Phase | File | Theme |
|---|---|---|
| 1 | [phase-1-mvp.md](./phase-1-mvp.md) | MVP: profile + image menu + public page + QR |

Later phases (structured menu, online ordering, growth & monetization) are on the
future roadmap and will get their own files when we're ready to plan them.

## Monetization tiers (target)

> **Scope for now:** we are implementing the **Free plan only**. The Pro tier below is
> documented as a future target — no billing, plan gating, or Pro-only features are built yet.

- **Free (current scope):** 1 business, 5 menu images, QR code, public landing page, basic analytics
- **Pro (future):** unlimited menu images, multiple themes, remove branding, custom domain, advanced analytics, priority support

## How to use these docs

Each phase file is self-contained: **goal**, **data-model changes**, an ordered **task checklist**, and the **files to touch**. To build a phase, tell the assistant:

> implement phase 1

Build phases in order — each assumes the previous one is in place. Phase 1 is the immediately shippable MVP.
