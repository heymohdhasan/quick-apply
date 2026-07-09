import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

// Update the currently signed-in user's own profile (name, email, password).
// Works for any authenticated user (admin or super-admin) on their own account.
export async function PATCH(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const data: { name?: string; email?: string } = {};

  if ("name" in body) {
    const name = String(body.name).trim();
    if (!name) {
      return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 });
    }
    data.name = name;
  }

  if ("email" in body) {
    const email = String(body.email).trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: "Email cannot be empty" }, { status: 400 });
    }
    if (email !== session.user.email.toLowerCase()) {
      const clash = await prisma.user.findUnique({ where: { email } });
      if (clash) {
        return NextResponse.json(
          { error: "A user with this email already exists" },
          { status: 409 }
        );
      }
      data.email = email;
    }
  }

  // Password change requires the current password.
  if (body.newPassword) {
    const newPassword = String(body.newPassword);
    const currentPassword = String(body.currentPassword || "");
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters" },
        { status: 400 }
      );
    }
    if (!currentPassword) {
      return NextResponse.json(
        { error: "Current password is required to set a new password" },
        { status: 400 }
      );
    }

    const account = await prisma.account.findFirst({
      where: { userId, providerId: "credential" },
    });
    if (!account?.password) {
      return NextResponse.json(
        { error: "No password is set on this account" },
        { status: 400 }
      );
    }

    const ctx = await auth.$context;
    const valid = await ctx.password.verify({
      hash: account.password,
      password: currentPassword,
    });
    if (!valid) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 400 }
      );
    }

    const hashedPassword = await ctx.password.hash(newPassword);
    await prisma.account.update({
      where: { id: account.id },
      data: { password: hashedPassword },
    });
  }

  if (Object.keys(data).length > 0) {
    await prisma.user.update({ where: { id: userId }, data });
  }

  const updated = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });
  return NextResponse.json(updated);
}
