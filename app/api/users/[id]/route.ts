import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { ApiError, errorResponse } from "@/lib/api-error";
import { assertCanManage, assertNotLastSuperAdmin } from "@/lib/users";
import { NextResponse } from "next/server";
import type { Role } from "@/lib/generated/prisma";

// Edit a user. Super-admins can edit anyone (incl. role + business); admins can
// edit only admins in their own business (name/email/password only).
export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "User not found");

    assertCanManage(session.user, target);

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new ApiError(400, "Invalid body");
    }

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const data: {
      name?: string;
      email?: string;
      role?: Role;
      businessId?: string | null;
    } = {};

    if ("name" in body) {
      const name = String(body.name).trim();
      if (!name) throw new ApiError(400, "Name cannot be empty");
      data.name = name;
    }

    if ("email" in body) {
      const email = String(body.email).trim().toLowerCase();
      if (!email) throw new ApiError(400, "Email cannot be empty");
      if (email !== target.email) {
        const clash = await prisma.user.findUnique({ where: { email } });
        if (clash) throw new ApiError(409, "A user with this email already exists");
        data.email = email;
      }
    }

    // Role change — super-admin only.
    if ("role" in body && isSuperAdmin) {
      const newRole: Role = body.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN";
      if (newRole !== target.role) {
        if (target.role === "SUPER_ADMIN" && newRole !== "SUPER_ADMIN") {
          await assertNotLastSuperAdmin();
        }
        data.role = newRole;
        if (newRole === "SUPER_ADMIN") data.businessId = null;
      }
    }

    // Business reassignment — super-admin only, and only meaningful for admins.
    if ("businessId" in body && isSuperAdmin) {
      const effectiveRole: Role = data.role ?? target.role;
      if (effectiveRole === "ADMIN") {
        const businessId = body.businessId ? String(body.businessId) : null;
        if (!businessId) throw new ApiError(400, "A business is required for an admin");
        const business = await prisma.business.findUnique({
          where: { id: businessId },
        });
        if (!business) throw new ApiError(404, "Business not found");
        data.businessId = businessId;
      }
    }

    // A newly-demoted admin must end up with a business.
    if (
      data.role === "ADMIN" &&
      data.businessId === undefined &&
      !target.businessId
    ) {
      throw new ApiError(400, "A business is required for an admin");
    }

    if (Object.keys(data).length > 0) {
      await prisma.user.update({ where: { id }, data });
    }

    // Optional password reset (manager resetting a managed account — no current
    // password needed; self-service password change lives at /api/profile).
    if (body.password) {
      const password = String(body.password);
      if (password.length < 8) {
        throw new ApiError(400, "Password must be at least 8 characters");
      }
      const ctx = await auth.$context;
      const hashedPassword = await ctx.password.hash(password);
      await prisma.account.updateMany({
        where: { userId: id, providerId: "credential" },
        data: { password: hashedPassword },
      });
    }

    const updated = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        businessId: true,
      },
    });
    return NextResponse.json(updated);
  } catch (e) {
    return errorResponse(e);
  }
}

// Remove a user (scope enforced; last super-admin + self-delete guarded).
export async function DELETE(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "User not found");

    assertCanManage(session.user, target);

    if (target.id === session.user.id) {
      throw new ApiError(
        400,
        "You cannot delete your own account here. Use your profile page."
      );
    }
    if (target.role === "SUPER_ADMIN") {
      await assertNotLastSuperAdmin();
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    return errorResponse(e);
  }
}
