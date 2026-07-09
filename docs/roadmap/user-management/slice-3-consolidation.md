# Slice 3 — Consolidate the super-admin panel

> **Status:** not started
> **Depends on:** Slice 2 (the `/dashboard/users` screen must fully cover user management first).

## Goal

Remove the now-duplicated admin management from the super-admin panel and delete the superseded `/api/admins*` routes, leaving `/dashboard/users` as the single place users are managed.

## Scope

- **Refactor** [components/dashboard/super-admin-panel.tsx](../../../components/dashboard/super-admin-panel.tsx):
  - Remove the `AdminRow` component, the per-business "Add admin" form, and the inline admins list.
  - Keep business creation + the business list. Each business row keeps its admin **count** and gains a **"Manage users"** link → `/dashboard/users`.
- **Delete** the superseded routes (their only callers were the panel bits removed above):
  - `app/api/admins/route.ts`
  - `app/api/admins/[id]/route.ts`
- Grep for any lingering references to `/api/admins` and update them to `/api/users`.

## Files to touch

- Edit: `components/dashboard/super-admin-panel.tsx` (strip admin management, add "Manage users" link)
- Delete: `app/api/admins/route.ts`, `app/api/admins/[id]/route.ts`

## Reused utilities

None new — this slice is deletion + a link. After it, confirm `npx tsc --noEmit` is clean and `npm run build` passes (no dangling imports of the removed routes/components).
