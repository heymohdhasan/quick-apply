# Slice 1 — User-management API + authorization core

> **Status:** not started
> Backend only — fully verifiable via curl before any UI exists. Non-breaking (old `/api/admins*` stays in place until Slice 3).

## Goal

A single, authoritative set of user-management endpoints that enforce the [permission model](./README.md#permission-model-enforced-in-api-mirrored-in-ui) for both super-admins and admins.

## Scope

- **`POST /api/users`** — create a user. Body `{ name, email, password, role, businessId? }`.
  - Super-admin: `role` may be `ADMIN` (businessId required + must exist) or `SUPER_ADMIN` (businessId ignored → null).
  - Admin: force `role = ADMIN` and `businessId = session.user.businessId`; reject `SUPER_ADMIN` or any other business → 403.
- **`PATCH /api/users/[id]`** — edit `name` / `email` / `password`; super-admin may additionally change `role` and `businessId`. Admins may only edit own-business admins and cannot change role/business.
- **`DELETE /api/users/[id]`** — remove a user, subject to scope + safety guards.

## Authorization core (shared source of truth)

Add helpers to [lib/users.ts](../../../lib/users.ts) so both routes share one implementation:

- `resolveCreateInput(actor, body)` → validated `{ name, email, password, role, businessId }` or throws a typed error (status + message). Applies the create rules above.
- `assertCanManage(actor, target)` → throws 403 if the actor may not edit/delete the target (admins limited to `role=ADMIN && businessId === actor.businessId`).
- Safety guards used by PATCH/DELETE:
  - Block delete/role-demotion of the **last** `SUPER_ADMIN` (count check).
  - Block deleting **self** (`target.id === actor.id`).

Return shape for errors: `{ error }` with the right HTTP status (400 validation, 401 unauth, 403 forbidden, 404 not found, 409 duplicate email) — mirror the existing conventions in [app/api/admins/[id]/route.ts](../../../app/api/admins/[id]/route.ts).

## Reused utilities

- `createUserWithPassword` ([lib/users.ts](../../../lib/users.ts)) — creation (already supports `role` + nullable `businessId`).
- `auth.$context.password.hash` — password reset; verify current pattern already used in the existing admin PATCH.
- `auth.api.getSession({ headers })` — actor/session.
- `prisma` — user/business queries, email-uniqueness check.

## Files to touch

- New: `app/api/users/route.ts` (`POST`)
- New: `app/api/users/[id]/route.ts` (`PATCH`, `DELETE`)
- Edit: `lib/users.ts` (add `resolveCreateInput`, `assertCanManage`, guard helpers)
- Leave untouched this slice: `app/api/admins/route.ts`, `app/api/admins/[id]/route.ts` (removed in Slice 3)
