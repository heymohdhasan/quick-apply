import prisma from "../lib/prisma";
import { createUserWithPassword } from "../lib/users";

/**
 * Bootstraps the first super-admin. There is no public sign-up, so this is how
 * the very first account gets created. Configure via env:
 *   SEED_SUPER_ADMIN_EMAIL, SEED_SUPER_ADMIN_PASSWORD, SEED_SUPER_ADMIN_NAME
 */
async function main() {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL || "superadmin@example.com";
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD || "changeme123";
  const name = process.env.SEED_SUPER_ADMIN_NAME || "Super Admin";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Super-admin already exists: ${email} (skipping)`);
    return;
  }

  await createUserWithPassword({
    name,
    email,
    password,
    role: "SUPER_ADMIN",
  });

  console.log(`Created super-admin: ${email}`);
  console.log("Log in and change the password / create businesses + admins.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
