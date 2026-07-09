import { headers } from "next/headers";

/** Absolute origin of the current request (used for public links + QR codes). */
export async function getBaseUrl() {
  const h = await headers();
  const host =
    h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || "http";
  return `${proto}://${host}`;
}
