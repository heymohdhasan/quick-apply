import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { UTApi } from "uploadthing/server";

const utapi = new UTApi();

// Delete a menu image (scoped to the caller's business; super-admin may delete any).
export async function DELETE(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;

  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const image = await prisma.menuImage.findUnique({ where: { id } });
  if (!image) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  if (!isSuperAdmin && image.businessId !== session.user.businessId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await utapi.deleteFiles(image.fileKey);
  await prisma.menuImage.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
