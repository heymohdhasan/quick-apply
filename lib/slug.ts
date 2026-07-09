// Slugs that must never be used as a business slug because they collide with
// app routes (or are otherwise reserved). The public profile lives at /[slug],
// so any top-level route name belongs here.
export const RESERVED_SLUGS = new Set([
  "dashboard",
  "login",
  "logout",
  "signup",
  "sign-up",
  "sign-in",
  "api",
  "admin",
  "b",
  "settings",
  "account",
  "public",
  "assets",
  "static",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

/** Normalize free text into a URL-safe slug candidate. */
export function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Returns an error message if the slug is invalid/reserved, else null. */
export function slugError(slug: string): string | null {
  if (!slug) return "Slug is required";
  if (slug.length < 3) return "Slug must be at least 3 characters";
  if (slug.length > 50) return "Slug must be at most 50 characters";
  if (!/^[a-z0-9-]+$/.test(slug))
    return "Only lowercase letters, numbers, and hyphens are allowed";
  if (RESERVED_SLUGS.has(slug)) return "This slug is reserved";
  return null;
}
