import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { normalizeSlug, slugError } from "@/lib/slug";
import { NextResponse } from "next/server";
import { UTApi } from "uploadthing/server";

const utapi = new UTApi();

// UploadThing file URLs look like https://<app>.ufs.sh/f/<key>. Logo/cover are
// stored as URLs only, so parse the storage key back out for cleanup.
function ufsKeyFromUrl(url: string | null): string | null {
  if (!url) return null;
  const marker = "/f/";
  const i = url.indexOf(marker);
  if (i === -1) return null;
  const key = url.slice(i + marker.length).split(/[/?#]/)[0];
  return key || null;
}

// Fields an admin/super-admin may edit on a business.
const TEXT_FIELDS = [
  "name",
  "tagline",
  "description",
  "category",
  "logoUrl",
  "coverUrl",
  "phone",
  "whatsapp",
  "email",
  "website",
  "address",
  "mapsUrl",
  "themeColor",
] as const;

export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  // Admins may only edit the business they're assigned to.
  if (!isSuperAdmin && session.user.businessId !== id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const business = await prisma.business.findUnique({ where: { id } });
  if (!business) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};

  for (const field of TEXT_FIELDS) {
    if (field in body) {
      const value = body[field];
      if (value === null || value === "") {
        data[field] = field === "name" ? business.name : null;
      } else if (typeof value === "string") {
        data[field] = value.trim();
      }
    }
  }

  if ("name" in body && (!body.name || !String(body.name).trim())) {
    return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 });
  }

  if ("published" in body) {
    data.published = Boolean(body.published);
  }
  if ("socials" in body && (body.socials === null || typeof body.socials === "object")) {
    data.socials = body.socials;
  }
  if ("hours" in body && (body.hours === null || typeof body.hours === "object")) {
    data.hours = body.hours;
  }

  // Slug changes are allowed but validated + uniqueness-checked.
  if ("slug" in body) {
    const slug = normalizeSlug(String(body.slug));
    const err = slugError(slug);
    if (err) return NextResponse.json({ error: err }, { status: 400 });
    if (slug !== business.slug) {
      const taken = await prisma.business.findUnique({ where: { slug } });
      if (taken) {
        return NextResponse.json(
          { error: "Slug is already taken" },
          { status: 409 }
        );
      }
      data.slug = slug;
    }
  }

  const updated = await prisma.business.update({ where: { id }, data });
  return NextResponse.json(updated);
}

// Delete a business (super-admin only). Also deletes its admin accounts and
// menu images, and best-effort removes its files from UploadThing storage.
export async function DELETE(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const business = await prisma.business.findUnique({
    where: { id },
    include: { menuImages: { select: { fileKey: true } } },
  });
  if (!business) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  // Collect storage keys before the rows are gone.
  const fileKeys = [
    ...business.menuImages.map((img) => img.fileKey),
    ufsKeyFromUrl(business.logoUrl),
    ufsKeyFromUrl(business.coverUrl),
  ].filter((k): k is string => Boolean(k));

  // Delete admins first (their businessId is SetNull, which would otherwise
  // orphan them), then the business (menu-image rows cascade in the DB).
  await prisma.$transaction([
    prisma.user.deleteMany({ where: { businessId: id, role: "ADMIN" } }),
    prisma.business.delete({ where: { id } }),
  ]);

  // Storage cleanup is best-effort — never fail the request over orphaned files.
  if (fileKeys.length > 0) {
    try {
      await utapi.deleteFiles(fileKeys);
    } catch (e) {
      console.error("Failed to delete UploadThing files for business", id, e);
    }
  }

  return NextResponse.json({ success: true });
}
