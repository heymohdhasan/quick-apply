import { randomUUID } from "crypto";
import prisma from "./prisma";
import { auth } from "./auth";
import { ApiError } from "./api-error";
import type { Role } from "./generated/prisma";

type CreateUserInput = {
  name: string;
  email: string;
  password: string;
  role: Role;
  businessId?: string | null;
};

/** The acting user (from the session) performing a management action. */
export type Actor = {
  id: string;
  role?: string | null;
  businessId?: string | null;
};

/** A user being managed (subset of the User model). */
export type ManagedTarget = {
  id: string;
  role: Role;
  businessId: string | null;
};

/**
 * Validates + normalizes a create-user request against the actor's permissions.
 * Returns the fields to create, or throws an ApiError. DB-level checks
 * (business existence, email uniqueness) are done by the caller.
 */
export function resolveCreateInput(
  actor: Actor,
  body: unknown
): CreateUserInput & { role: Role; businessId: string | null } {
  const b = (body ?? {}) as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  const password = typeof b.password === "string" ? b.password : "";
  const requestedRole = typeof b.role === "string" ? b.role : undefined;
  const requestedBusinessId =
    typeof b.businessId === "string" ? b.businessId : undefined;

  if (!name || !email || !password) {
    throw new ApiError(400, "name, email and password are required");
  }
  if (password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters");
  }

  let role: Role;
  let businessId: string | null;

  if (actor.role === "SUPER_ADMIN") {
    role = requestedRole === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN";
    if (role === "ADMIN") {
      if (!requestedBusinessId) {
        throw new ApiError(400, "A business is required for an admin");
      }
      businessId = requestedBusinessId;
    } else {
      businessId = null;
    }
  } else if (actor.role === "ADMIN") {
    if (requestedRole && requestedRole !== "ADMIN") {
      throw new ApiError(403, "You can only create admins");
    }
    if (!actor.businessId) {
      throw new ApiError(403, "You are not assigned to a business");
    }
    if (requestedBusinessId && requestedBusinessId !== actor.businessId) {
      throw new ApiError(403, "You can only add admins to your own business");
    }
    role = "ADMIN";
    businessId = actor.businessId;
  } else {
    throw new ApiError(403, "Forbidden");
  }

  return { name, email, password, role, businessId };
}

/**
 * Throws if the actor may not edit/delete the target.
 * Super-admins may manage anyone; admins only admins in their own business.
 */
export function assertCanManage(actor: Actor, target: ManagedTarget) {
  if (actor.role === "SUPER_ADMIN") return;
  if (actor.role === "ADMIN") {
    if (target.role !== "ADMIN" || target.businessId !== actor.businessId) {
      throw new ApiError(403, "You can only manage admins in your own business");
    }
    return;
  }
  throw new ApiError(403, "Forbidden");
}

/**
 * Guards against removing the last super-admin (call before deleting or
 * demoting a target that is currently a SUPER_ADMIN).
 */
export async function assertNotLastSuperAdmin() {
  const count = await prisma.user.count({ where: { role: "SUPER_ADMIN" } });
  if (count <= 1) {
    throw new ApiError(400, "Cannot remove the last super-admin");
  }
}

/**
 * Creates a user + credential account with a password hashed by Better Auth's
 * own hasher, so the account is fully compatible with the sign-in flow.
 *
 * We do this manually (rather than the sign-up endpoint) because public
 * sign-up is disabled — only a super-admin provisions accounts.
 */
export async function createUserWithPassword({
  name,
  email,
  password,
  role,
  businessId = null,
}: CreateUserInput) {
  const ctx = await auth.$context;
  const hashedPassword = await ctx.password.hash(password);
  const id = randomUUID();

  const user = await prisma.user.create({
    data: {
      id,
      name,
      email,
      emailVerified: true,
      role,
      businessId,
    },
  });

  await prisma.account.create({
    data: {
      id: randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: hashedPassword,
    },
  });

  return user;
}
