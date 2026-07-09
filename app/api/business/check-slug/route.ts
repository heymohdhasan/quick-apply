import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { normalizeSlug, slugError } from "@/lib/slug";
import { NextResponse } from "next/server";

// Live slug availability check for the dashboard forms (authenticated users).
export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const slug = normalizeSlug(searchParams.get("slug") || "");
  const excludeId = searchParams.get("excludeId") || undefined;

  const err = slugError(slug);
  if (err) {
    return NextResponse.json({ slug, available: false, reason: err });
  }

  const existing = await prisma.business.findUnique({ where: { slug } });
  const available = !existing || existing.id === excludeId;

  return NextResponse.json({
    slug,
    available,
    reason: available ? null : "Slug is already taken",
  });
}
