# Phase 1 — MVP (Digital Business Profile)

> **Status:** not started
> **Depends on:** existing auth + upload foundation (already in repo)

## Goal

Role-based flow (two user types: **super-admin** and **admin**):

**Super-admin can:**
1. Log in.
2. **Create a business** (name + slug).
3. **Create admins** for that business and assign them to it (a business can have **multiple admins**).

**Admin can:**
1. Log in.
2. **Edit their assigned business's details** and **upload menu images**.

**Result (for every business):**
- A **beautiful public business profile** at `/[slug]`.
- A **downloadable QR code**.
- A **single shareable link** serving as both digital menu and business profile.

> There is **no open self-signup**. The super-admin bootstraps businesses and admins; admins only log in and manage the business they're assigned to.

This is the immediately shippable, immediately valuable product.

## Data model — additions to `prisma/schema.prisma`

```prisma
enum Role {
  SUPER_ADMIN
  ADMIN
}

model Business {
  id          String   @id @default(cuid())
  createdById String?                           // super-admin who created it
  createdBy   User?    @relation("BusinessCreator", fields: [createdById], references: [id])
  admins      User[]   @relation("BusinessAdmins")   // a business can have multiple admins
  slug        String   @unique                  // powers /[slug]
  name        String
  tagline     String?
  description String?
  category    String?                           // Restaurant, Cafe, Salon…
  logoUrl     String?
  coverUrl    String?
  phone       String?
  whatsapp    String?
  email       String?
  website     String?
  address     String?
  mapsUrl     String?                           // Google Maps / directions link
  socials     Json?                             // { instagram, facebook, x, youtube, ... }
  hours       Json?                             // { mon: "9-5", ... }
  themeColor  String?                           // Pro later; default for now
  published   Boolean  @default(false)
  views       Int      @default(0)              // basic analytics (free tier)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  menuImages  MenuImage[]
}

model MenuImage {
  id         String   @id @default(cuid())
  businessId String
  business   Business @relation(fields: [businessId], references: [id], onDelete: Cascade)
  url        String
  fileKey    String                             // for UTApi delete
  caption    String?
  order      Int      @default(0)
  createdAt  DateTime @default(now())
}
```

Also extend `User` with a role and the business an admin is assigned to:

```prisma
model User {
  // ...existing better-auth fields...
  role              Role       @default(ADMIN)      // SUPER_ADMIN or ADMIN
  businessId        String?                          // the business this admin manages (null for super-admin)
  business          Business?  @relation("BusinessAdmins", fields: [businessId], references: [id], onDelete: SetNull)
  createdBusinesses Business[] @relation("BusinessCreator")   // businesses this super-admin created
}
```

- A **business → admins** is one-to-many (`Business.admins` ⇄ `User.business`): a business can have multiple admins; each admin manages one business.
- A **super-admin → businesses** is one-to-many (`Business.createdBy` ⇄ `User.createdBusinesses`).
- The first **super-admin** is bootstrapped via a seed script or by promoting a user (`role = SUPER_ADMIN`); there is no self-signup.

The generic `Upload` model can stay for now, or be removed once the demo `app/page.tsx` is replaced — decide during this phase (removing it also means dropping `app/api/uploads/*` and the `Upload` relation on `User`).

## Task checklist

- [ ] **1. Schema & migration**
  - Add the `Role` enum, `Business` + `MenuImage` models, and extend `User` with `role`, `businessId`, and the `business` / `createdBusinesses` relations.
  - Run `npx prisma migrate dev --name business_profile_roles` and `npx prisma generate`.
  - Add a **seed** (`prisma/seed.ts`) that creates the first **super-admin** (email/password from env), since there is no self-signup.

- [ ] **2. Auth, roles & route protection**
  - Add a `role` field to Better Auth users. Prefer the **Better Auth admin plugin** (roles + admin-creates-users + optional ban/impersonate) so the super-admin can provision admins; otherwise use `additionalFields` on the user + a custom create-user endpoint.
  - Single `app/(auth)/login/page.tsx` reusing `signIn` from `lib/auth-client.ts`. **Remove open signup** (no `signUp` for the public).
  - Add `middleware.ts`: protect `/dashboard/**` (redirect to `/login` when no session) and gate `/dashboard/admin/**` (super-admin only). Enforce role again in server handlers — middleware is not the security boundary.
  - After login, redirect: super-admin → `/dashboard/admin`, admin → `/dashboard`.

- [ ] **3. Super-admin area (`/dashboard/admin`)** — super-admin only
  - **Create/list/manage businesses** (name + slug). Persist via server action or `app/api/business/route.ts` (guard: session + `role === SUPER_ADMIN`).
  - **Create admins** and assign them to a business (set `User.role = ADMIN`, `User.businessId`); support **multiple admins per business**. Use the Better Auth admin plugin's create-user (sends credentials / invite).
  - **Slug availability check** endpoint + **reserved-words guard** (`dashboard`, `login`, `api`, `b`, `admin`, `_next`, `favicon.ico`, …).

- [ ] **4. Admin business editor (`/dashboard`)** — admin (and super-admin) for a specific business
  - `app/dashboard/page.tsx` — **edit the business the current admin is assigned to** (`session.user.businessId`); super-admins can edit any via a selector.
  - Every write is scoped to the caller's `businessId` (an admin can only edit their own business).
  - Fields: name, tagline, description, category, logo, cover, phone, whatsapp, email, website, address, mapsUrl, socials, hours, published toggle.

- [ ] **5. Menu image manager**
  - Reuse `mediaUploader` in `app/api/uploadthing/core.ts`; extend the middleware to resolve the caller's `businessId` (from `session.user`) and pass it in metadata.
  - In `onUploadComplete`, create a `MenuImage` (not the generic `Upload`) scoped to that business.
  - Delete endpoint: `UTApi().deleteFiles(fileKey)` + DB delete. **Fix the existing ownership bug** — verify the image's `businessId` matches the caller's business (or caller is super-admin) before deleting.
  - Optional: drag-to-reorder writing `order`.
  - Enforce the free-tier limit of **5 images** (Pro = unlimited, Phase 4).

- [ ] **6. Public profile (`/[slug]`)**
  - `app/[slug]/page.tsx` as a **server component** (SSR, no auth).
  - Fetch business by slug; `notFound()` if missing or `published === false`.
  - Render: logo/cover, name/tagline/description, tap-to-call (`tel:`), WhatsApp deep link (`https://wa.me/<number>`), directions (`mapsUrl`), social icons (lucide), hours, and the menu image gallery ordered by `order`.
  - Increment `views` (fire-and-forget update).
  - Add `generateMetadata` for OG/Twitter tags so shared links show a rich preview.

- [ ] **7. QR code**
  - Add the `qrcode` dependency.
  - On `/dashboard`, show the public URL + a rendered QR encoding `https://<host>/[slug]`, with a **Download** button (PNG/SVG). Put it in `components/qr-code.tsx`.

- [ ] **8. New landing page**
  - Replace the demo `app/page.tsx` with a simple marketing page + a **Login** CTA → `/login` (no public signup). Redirect logged-in users to their dashboard by role.

- [ ] **9. Housekeeping**
  - Update `next.config.ts` `images.remotePatterns` if new image hosts are used (UploadThing `**.ufs.sh` is already whitelisted).
  - **Security:** real-looking secrets are committed in `.env` (UploadThing token + `BETTER_AUTH_SECRET`) — rotate them and keep them out of git history. Do not commit further.

## Files to touch

- `prisma/schema.prisma` — `Role` enum, `Business` + `MenuImage`, extended `User`
- `prisma/seed.ts` — new (bootstrap the first super-admin)
- `lib/auth.ts` — enable roles (Better Auth admin plugin / `additionalFields`)
- `middleware.ts` — new (protect `/dashboard/**`; super-admin gate on `/dashboard/admin/**`)
- `app/(auth)/login/page.tsx` — new (login only; no public signup)
- `app/dashboard/admin/page.tsx` — new (super-admin: manage businesses + create/assign admins)
- `app/dashboard/page.tsx` — new (admin: edit assigned business + menu manager + QR)
- `app/api/business/route.ts` — new (create/update business, slug check; role-guarded)
- `app/api/admins/route.ts` — new (super-admin creates/assigns admins)
- `app/api/uploadthing/core.ts` — extend metadata (`businessId`) + create `MenuImage`
- `app/api/menu-images/[id]/route.ts` — new (business-scoped delete)
- `app/[slug]/page.tsx` — new (public SSR profile)
- `components/qr-code.tsx` — new
- `app/page.tsx` — replace demo with marketing landing (Login CTA)
