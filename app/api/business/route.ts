import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { normalizeSlug, slugError } from "@/lib/slug";
import { NextResponse } from "next/server";

// Create a business (super-admin only).
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const slug = normalizeSlug(typeof body?.slug === "string" ? body.slug : "");

  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }
  const slugErr = slugError(slug);
  if (slugErr) {
    return NextResponse.json({ error: slugErr }, { status: 400 });
  }

  const existing = await prisma.business.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: "Slug is already taken" }, { status: 409 });
  }

  const business = await prisma.business.create({
    data: {
      name,
      slug,
      createdById: session.user.id,
    },
  });

  return NextResponse.json(business, { status: 201 });
}
