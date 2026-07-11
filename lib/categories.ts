/**
 * Single source of truth for business categories.
 *
 * `value` is the stable key stored in `business.category` — it must NOT be
 * renamed once shipped (existing rows reference it). `label` and
 * `showcaseLabel` are display-only and can be reworded freely.
 */
export const BUSINESS_CATEGORIES = [
  { value: "cafe", label: "Cafe", showcaseLabel: "Menu" },
  { value: "restaurant", label: "Restaurant", showcaseLabel: "Menu" },
  { value: "bakery", label: "Bakery", showcaseLabel: "Menu" },
  { value: "bar", label: "Bar / Pub", showcaseLabel: "Menu" },
  { value: "salon", label: "Salon & Spa", showcaseLabel: "Services" },
  { value: "gym", label: "Gym & Fitness", showcaseLabel: "Classes" },
  { value: "retail", label: "Retail / Shop", showcaseLabel: "Catalog" },
  { value: "services", label: "Professional Services", showcaseLabel: "Portfolio" },
  { value: "freelancer", label: "Freelancer / Creative", showcaseLabel: "Portfolio" },
  { value: "realestate", label: "Real Estate", showcaseLabel: "Listings" },
  { value: "events", label: "Events & Venues", showcaseLabel: "Gallery" },
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

/** Fallback heading when a category is unset or unrecognized. */
const DEFAULT_SHOWCASE_LABEL = "Gallery";

function findByValue(value: string | null | undefined) {
  if (!value) return undefined;
  return BUSINESS_CATEGORIES.find((c) => c.value === value);
}

/** Heading for the image showcase section (e.g. "Menu", "Services"). */
export function getShowcaseLabel(value: string | null | undefined): string {
  return findByValue(value)?.showcaseLabel ?? DEFAULT_SHOWCASE_LABEL;
}

/**
 * Human-readable category label for display.
 * Unknown but non-empty values are returned verbatim so legacy free-text
 * rows stay readable; empty values return null so the subtitle is hidden.
 */
export function getCategoryLabel(
  value: string | null | undefined
): string | null {
  if (!value) return null;
  return findByValue(value)?.label ?? value;
}
