import type { Business, MenuImage } from "./generated/prisma";
import type { EditableBusiness } from "@/components/dashboard/business-editor";

type BusinessWithImages = Business & { menuImages: MenuImage[] };

/** Maps a Prisma business (with images) to the client editor's shape. */
export function serializeBusiness(
  business: BusinessWithImages
): EditableBusiness {
  return {
    id: business.id,
    slug: business.slug,
    name: business.name,
    tagline: business.tagline,
    description: business.description,
    category: business.category,
    logoUrl: business.logoUrl,
    coverUrl: business.coverUrl,
    themeColor: business.themeColor,
    phone: business.phone,
    whatsapp: business.whatsapp,
    email: business.email,
    website: business.website,
    address: business.address,
    mapsUrl: business.mapsUrl,
    socials: (business.socials as Record<string, string> | null) ?? null,
    hours: (business.hours as { text?: string } | null) ?? null,
    published: business.published,
    menuImages: business.menuImages.map((img) => ({
      id: img.id,
      url: img.url,
      caption: img.caption,
    })),
  };
}
