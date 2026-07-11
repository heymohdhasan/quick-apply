import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { MenuGallery } from "@/components/menu-gallery";
import { getCategoryLabel, getShowcaseLabel } from "@/lib/categories";
import {
  Phone,
  MessageCircle,
  Mail,
  Globe,
  MapPin,
  Link2,
  Clock,
} from "lucide-react";

async function getBusiness(slug: string) {
  return prisma.business.findFirst({
    where: { slug, published: true },
    include: { menuImages: { orderBy: { order: "asc" } } },
  });
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const business = await getBusiness(slug);
  if (!business) return { title: "Not found" };

  const title = business.tagline
    ? `${business.name} — ${business.tagline}`
    : business.name;
  const description =
    business.description || `View ${business.name}'s profile.`;
  const image = business.coverUrl || business.logoUrl || undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: image ? [{ url: image }] : undefined,
      type: "website",
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

const digits = (s: string) => s.replace(/[^\d]/g, "");

export default async function PublicProfilePage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const business = await getBusiness(slug);
  if (!business) notFound();

  // Basic analytics — count the visit (fire-and-forget).
  prisma.business
    .update({ where: { id: business.id }, data: { views: { increment: 1 } } })
    .catch(() => {});

  const socials = (business.socials as Record<string, string> | null) ?? {};
  const hours = (business.hours as { text?: string } | null)?.text;

  const socialLinks = [
    { key: "instagram", label: "Instagram", url: socials.instagram },
    { key: "facebook", label: "Facebook", url: socials.facebook },
    { key: "x", label: "X", url: socials.x },
    { key: "youtube", label: "YouTube", url: socials.youtube },
  ].filter((s) => s.url);

  const actions = [
    business.phone && {
      label: "Call",
      href: `tel:${business.phone}`,
      Icon: Phone,
    },
    business.whatsapp && {
      label: "WhatsApp",
      href: `https://wa.me/${digits(business.whatsapp)}`,
      Icon: MessageCircle,
    },
    business.mapsUrl && {
      label: "Directions",
      href: business.mapsUrl,
      Icon: MapPin,
    },
    business.email && {
      label: "Email",
      href: `mailto:${business.email}`,
      Icon: Mail,
    },
    business.website && {
      label: "Website",
      href: business.website,
      Icon: Globe,
    },
  ].filter(Boolean) as { label: string; href: string; Icon: typeof Phone }[];

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl pb-16">
        {/* Cover */}
        <div className="relative aspect-[3/1] w-full bg-muted">
          {business.coverUrl && (
            <Image
              src={business.coverUrl}
              alt=""
              fill
              className="object-cover"
              priority
            />
          )}
        </div>

        <div className="px-5">
          {/* Logo + name */}
          <div className="-mt-10 flex items-end gap-4">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border-4 border-background bg-muted">
              {business.logoUrl && (
                <Image
                  src={business.logoUrl}
                  alt={business.name}
                  fill
                  className="object-cover"
                />
              )}
            </div>
          </div>

          <div className="mt-3">
            <h1 className="font-heading text-2xl font-semibold">
              {business.name}
            </h1>
            {getCategoryLabel(business.category) && (
              <p className="text-sm text-muted-foreground">
                {getCategoryLabel(business.category)}
              </p>
            )}
            {business.tagline && (
              <p className="mt-1 text-sm">{business.tagline}</p>
            )}
          </div>

          {/* Quick actions */}
          {actions.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {actions.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <Icon className="size-4" />
                  {label}
                </a>
              ))}
            </div>
          )}

          {/* Description */}
          {business.description && (
            <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {business.description}
            </p>
          )}

          {/* Address */}
          {business.address && (
            <div className="mt-6 flex items-start gap-2 text-sm">
              <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span>{business.address}</span>
            </div>
          )}

          {/* Hours */}
          {hours && (
            <div className="mt-4 flex items-start gap-2 text-sm">
              <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span className="whitespace-pre-line">{hours}</span>
            </div>
          )}

          {/* Socials */}
          {socialLinks.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {socialLinks.map(({ key, label, url }) => (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm transition-colors hover:bg-muted"
                >
                  <Link2 className="size-3.5" />
                  {label}
                </a>
              ))}
            </div>
          )}

          {/* Menu */}
          <MenuGallery
            images={business.menuImages.map((img) => ({
              id: img.id,
              url: img.url,
              caption: img.caption,
            }))}
            businessName={business.name}
            label={getShowcaseLabel(business.category)}
          />
        </div>
      </div>
    </div>
  );
}
