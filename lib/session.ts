import { headers } from "next/headers";
import { auth } from "./auth";

/** Reads the current session in a Server Component / route handler. */
export async function getServerSession() {
  return auth.api.getSession({ headers: await headers() });
}
