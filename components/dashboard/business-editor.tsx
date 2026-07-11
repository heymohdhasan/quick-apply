"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MenuManager, type MenuImageItem } from "./menu-manager";
import { ImageUploadField } from "./image-upload-field";
import { QrCode } from "@/components/qr-code";
import { BUSINESS_CATEGORIES, getShowcaseLabel } from "@/lib/categories";
import { ExternalLink } from "lucide-react";

export type EditableBusiness = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  category: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  themeColor: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  mapsUrl: string | null;
  socials: Record<string, string> | null;
  hours: { text?: string } | null;
  published: boolean;
  menuImages: MenuImageItem[];
};

const SOCIAL_KEYS = ["instagram", "facebook", "x", "youtube"] as const;

export function BusinessEditor({
  business,
  publicBaseUrl,
}: {
  business: EditableBusiness;
  publicBaseUrl: string;
}) {
  const router = useRouter();

  const [form, setForm] = useState({
    name: business.name,
    slug: business.slug,
    tagline: business.tagline ?? "",
    description: business.description ?? "",
    category: business.category ?? "",
    phone: business.phone ?? "",
    whatsapp: business.whatsapp ?? "",
    email: business.email ?? "",
    website: business.website ?? "",
    address: business.address ?? "",
    mapsUrl: business.mapsUrl ?? "",
    hours: business.hours?.text ?? "",
    themeColor: business.themeColor ?? "#4f46e5",
    published: business.published,
  });
  const [socials, setSocials] = useState<Record<string, string>>({
    instagram: business.socials?.instagram ?? "",
    facebook: business.socials?.facebook ?? "",
    x: business.socials?.x ?? "",
    youtube: business.socials?.youtube ?? "",
  });
  const [logoUrl, setLogoUrl] = useState<string | null>(business.logoUrl);
  const [coverUrl, setCoverUrl] = useState<string | null>(business.coverUrl);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const set = (key: keyof typeof form, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  const publicUrl = `${publicBaseUrl}/${business.slug}`;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    const cleanedSocials = Object.fromEntries(
      Object.entries(socials).filter(([, v]) => v.trim() !== "")
    );

    const res = await fetch(`/api/business/${business.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        slug: form.slug,
        tagline: form.tagline,
        description: form.description,
        category: form.category,
        phone: form.phone,
        whatsapp: form.whatsapp,
        email: form.email,
        website: form.website,
        address: form.address,
        mapsUrl: form.mapsUrl,
        logoUrl,
        coverUrl,
        themeColor: form.themeColor,
        socials: Object.keys(cleanedSocials).length ? cleanedSocials : null,
        hours: form.hours.trim() ? { text: form.hours.trim() } : null,
        published: form.published,
      }),
    });

    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to save");
      return;
    }
    const updated = await res.json();
    if (updated.slug && updated.slug !== business.slug) {
      set("slug", updated.slug);
    }
    setSaved(true);
    router.refresh();
  };

  const inputCls =
    "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Basics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Business name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slug">Public slug</Label>
                <Input
                  id="slug"
                  value={form.slug}
                  onChange={(e) => set("slug", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tagline">Tagline</Label>
                <Input
                  id="tagline"
                  value={form.tagline}
                  onChange={(e) => set("tagline", e.target.value)}
                  placeholder="A short line about your business"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="category">Category</Label>
                <select
                  id="category"
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                  className={inputCls}
                >
                  <option value="" disabled>
                    Select a category…
                  </option>
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={3}
                className={`${inputCls} h-auto`}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ImageUploadField
                businessId={business.id}
                label="Logo"
                value={logoUrl}
                onChange={setLogoUrl}
                aspect="square"
              />
              <ImageUploadField
                businessId={business.id}
                label="Cover image"
                value={coverUrl}
                onChange={setCoverUrl}
                aspect="wide"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="themeColor">Brand color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="themeColor"
                  type="color"
                  value={form.themeColor}
                  onChange={(e) => set("themeColor", e.target.value)}
                  className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-input bg-transparent p-0.5"
                  aria-label="Pick brand color"
                />
                <Input
                  value={form.themeColor}
                  onChange={(e) => set("themeColor", e.target.value)}
                  placeholder="#4f46e5"
                  className="max-w-[8rem] font-mono"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Used as the accent on your QR share card.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact & directions</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="whatsapp">WhatsApp number</Label>
              <Input
                id="whatsapp"
                value={form.whatsapp}
                onChange={(e) => set("whatsapp", e.target.value)}
                placeholder="15551234567"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="website">Website</Label>
              <Input id="website" value={form.website} onChange={(e) => set("website", e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" value={form.address} onChange={(e) => set("address", e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="mapsUrl">Google Maps / directions link</Label>
              <Input id="mapsUrl" value={form.mapsUrl} onChange={(e) => set("mapsUrl", e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Social media</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {SOCIAL_KEYS.map((key) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`social-${key}`} className="capitalize">
                  {key === "x" ? "X (Twitter)" : key}
                </Label>
                <Input
                  id={`social-${key}`}
                  value={socials[key]}
                  onChange={(e) =>
                    setSocials((s) => ({ ...s, [key]: e.target.value }))
                  }
                  placeholder="https://…"
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Opening hours</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              value={form.hours}
              onChange={(e) => set("hours", e.target.value)}
              rows={3}
              placeholder={"Mon–Fri: 9am–9pm\nSat–Sun: 10am–11pm"}
              className={`${inputCls} h-auto`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => set("published", e.target.checked)}
                className="size-4 accent-[var(--primary)]"
              />
              Published (visible to the public)
            </label>
            <div className="flex items-center gap-3">
              {saved && <span className="text-sm text-primary">Saved</span>}
              {error && <span className="text-sm text-destructive">{error}</span>}
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{getShowcaseLabel(form.category)}</CardTitle>
          </CardHeader>
          <CardContent>
            <MenuManager
              businessId={business.id}
              initialImages={business.menuImages}
            />
          </CardContent>
        </Card>
      </form>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle>Share your profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Link
              href={`/${business.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 break-all text-sm text-primary hover:underline"
            >
              {publicUrl} <ExternalLink className="size-3 shrink-0" />
            </Link>
            <QrCode
              value={publicUrl}
              fileName={`${business.slug}-qr`}
              logoUrl={logoUrl}
              businessName={form.name}
              themeColor={form.themeColor}
            />
            {!form.published && (
              <p className="text-xs text-muted-foreground">
                This profile is a draft — publish it (above) so the link works
                publicly.
              </p>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
