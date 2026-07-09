import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { ApiError, errorResponse } from "@/lib/api-error";
import { NextResponse } from "next/server";

// Persist a new display order for a business's menu images. Admins may reorder
// their own business's images; a super-admin may reorder any business's images.
// The target business is derived from the images themselves, never trusted from
// the client.
export async function PATCH(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session) throw new ApiError(401, "Unauthorized");

    const body = await req.json().catch(() => null);
    const orderedIds: unknown = body?.orderedIds;
    if (
      !Array.isArray(orderedIds) ||
      orderedIds.length === 0 ||
      !orderedIds.every((id) => typeof id === "string")
    ) {
      throw new ApiError(400, "orderedIds must be a non-empty array of ids");
    }
    const ids = orderedIds as string[];

    if (new Set(ids).size !== ids.length) {
      throw new ApiError(400, "orderedIds contains duplicates");
    }

    const images = await prisma.menuImage.findMany({
      where: { id: { in: ids } },
      select: { id: true, businessId: true },
    });

    if (images.length !== ids.length) {
      throw new ApiError(400, "Unknown image id(s)");
    }

    const businessIds = new Set(images.map((img) => img.businessId));
    if (businessIds.size !== 1) {
      throw new ApiError(400, "Images belong to different businesses");
    }
    const businessId = images[0].businessId;

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    if (!isSuperAdmin && businessId !== session.user.businessId) {
      throw new ApiError(403, "Forbidden");
    }

    // Guard against stale payloads: the request must cover exactly the
    // business's full set of images.
    const total = await prisma.menuImage.count({ where: { businessId } });
    if (total !== ids.length) {
      throw new ApiError(409, "Image set is out of date; please refresh");
    }

    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.menuImage.update({ where: { id }, data: { order: index } })
      )
    );

    return NextResponse.json({ success: true });
  } catch (e) {
    return errorResponse(e);
  }
}
