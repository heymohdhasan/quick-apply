import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

const f = createUploadthing();

// Free-tier limit: 5 menu images per business.
export const MAX_MENU_IMAGES = 5;

// Resolves the business the caller is allowed to upload for, throwing on any
// authorization problem. Admins are locked to their assigned business; a
// super-admin targets a business via the x-business-id header.
async function resolveBusinessId(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) throw new UploadThingError("Unauthorized");

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const headerBusinessId = req.headers.get("x-business-id");
  const businessId = isSuperAdmin ? headerBusinessId : session.user.businessId;

  if (!businessId) throw new UploadThingError("No business selected");
  if (!isSuperAdmin && businessId !== session.user.businessId) {
    throw new UploadThingError("Forbidden");
  }

  const business = await prisma.business.findUnique({
    where: { id: businessId },
  });
  if (!business) throw new UploadThingError("Business not found");

  return businessId;
}

export const ourFileRouter = {
  // Logo / cover images — returns the URL to the client; the form PATCHes it
  // onto the business. Not tracked in the MenuImage table.
  brandingImage: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async ({ req }) => {
      const businessId = await resolveBusinessId(req);
      return { businessId };
    })
    .onUploadComplete(async ({ file }) => {
      return { url: file.ufsUrl };
    }),

  menuImage: f({
    image: { maxFileSize: "4MB", maxFileCount: MAX_MENU_IMAGES },
  })
    .middleware(async ({ req }) => {
      const businessId = await resolveBusinessId(req);

      const count = await prisma.menuImage.count({ where: { businessId } });
      if (count >= MAX_MENU_IMAGES) {
        throw new UploadThingError(
          `Free plan allows up to ${MAX_MENU_IMAGES} menu images`
        );
      }

      return { businessId, nextOrder: count };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      await prisma.menuImage.create({
        data: {
          businessId: metadata.businessId,
          url: file.ufsUrl,
          fileKey: file.key,
          order: metadata.nextOrder,
        },
      });
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
