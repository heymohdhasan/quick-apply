# Slice 2 — `/dashboard/users` screen + navigation

> **Status:** not started
> **Depends on:** Slice 1 (the `/api/users` endpoints).

## Goal

A role-aware user-management screen at `/dashboard/users` that both admins and super-admins reach from the account dropdown.

## Scope

- **Page** `app/dashboard/users/page.tsx` (server component):
  - `getServerSession` ([lib/session.ts](../../../lib/session.ts)); redirect to `/login` if no session.
  - Load data by role:
    - super-admin → all users (`id, name, email, role, businessId`, joined `business.name`) + all businesses (for create/reassign dropdowns).
    - admin → users where `businessId = session.user.businessId AND role = ADMIN`.
  - Render `<UsersManager>` with `role`, `currentUserId`, `users`, and (super-admin only) `businesses`.
- **Component** `components/dashboard/users-manager.tsx` (client):
  - Create-user form whose fields adapt to role — super-admin gets a **role select** + **business select** (business required when role is ADMIN); admin gets name/email/password with business fixed to their own.
  - User list with inline **Edit** / **Remove** rows: role badge, business column (super-admin), self-delete hidden. Generalizes the existing `AdminRow` edit/remove pattern from [super-admin-panel.tsx](../../../components/dashboard/super-admin-panel.tsx).
  - Calls Slice 1's `POST /api/users`, `PATCH /api/users/[id]`, `DELETE /api/users/[id]`; `router.refresh()` after mutations.
  - Optional: client-side search + role/business filter for super-admins.
- **Navigation**: add a **Users** item to the account dropdown in [components/dashboard/dashboard-header.tsx](../../../components/dashboard/dashboard-header.tsx) (existing `@base-ui/react` `Menu`), shown for both roles, above Profile.

## Reused utilities / patterns

- `getServerSession` ([lib/session.ts](../../../lib/session.ts)), `prisma` for the queries.
- Existing UI kit: `Card`, `Input`, `Label`, `Button`, `@base-ui/react` `Menu` (dropdown).
- The `AdminRow` inline edit/remove pattern already in [super-admin-panel.tsx](../../../components/dashboard/super-admin-panel.tsx) — lift and generalize it here.

## Files to touch

- New: `app/dashboard/users/page.tsx`
- New: `components/dashboard/users-manager.tsx`
- Edit: `components/dashboard/dashboard-header.tsx` (add Users dropdown item)

Note: `/dashboard/users` sits under `/dashboard`, so it's already covered by the auth check in [middleware.ts](../../../middleware.ts). Role scope is enforced server-side (page query + Slice 1 API).
