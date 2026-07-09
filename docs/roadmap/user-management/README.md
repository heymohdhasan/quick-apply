# Feature — User Management Screen

A dedicated **`/dashboard/users`** screen for managing user accounts, available to **both roles** with different scope.

- **Super-admin** — manage **all** users across the platform, including creating/managing other super-admins and reassigning admins between businesses.
- **Admin** — fully manage **co-admins within their own business only** (create, edit, remove). Never sees or touches other businesses' users or super-admins.

This replaces the per-business "Add admin" forms currently embedded in the super-admin panel ([components/dashboard/super-admin-panel.tsx](../../../components/dashboard/super-admin-panel.tsx)) — that management is consolidated into the new screen.

## Permission model (enforced in API, mirrored in UI)

| Action | Super-admin | Admin |
|---|---|---|
| List users | all users (+ business names) | only `role=ADMIN` where `businessId = own` |
| Create ADMIN | any business (businessId required) | own business only (forced) |
| Create SUPER_ADMIN | yes (no businessId) | ❌ 403 |
| Edit name / email / password | any user | own-business admins only |
| Change role / reassign business | yes | ❌ (locked) |
| Delete user | any (except guards) | own-business admins only |

**Safety guards (both roles):**
- Cannot delete or demote the **last remaining super-admin**.
- Cannot delete **your own** account here (self-service lives at `/dashboard/profile`).
- Email uniqueness → 409; password min 8 chars → 400.

## No schema changes

`User.role` (`SUPER_ADMIN` / `ADMIN`) and `User.businessId` already exist ([prisma/schema.prisma](../../../prisma/schema.prisma)). Creating a super-admin = `role: SUPER_ADMIN, businessId: null`, already supported by `createUserWithPassword` ([lib/users.ts](../../../lib/users.ts)).

## Slices (build in order)

| Slice | File | What ships |
|---|---|---|
| 1 | [slice-1-api.md](./slice-1-api.md) | `/api/users` + `/api/users/[id]` + shared authorization core (curl-verifiable) |
| 2 | [slice-2-screen.md](./slice-2-screen.md) | `/dashboard/users` screen + `UsersManager` + nav link |
| 3 | [slice-3-consolidation.md](./slice-3-consolidation.md) | Strip admin mgmt from super-admin panel; remove old `/api/admins*` |

Each slice is independently shippable: Slice 1 is pure backend, Slice 2 adds the UI on top, Slice 3 is cleanup once the new screen fully covers user management.

To build one, say: **"implement slice N"**.
