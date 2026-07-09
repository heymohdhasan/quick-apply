import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import prisma from "./prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    // No open self-signup: the super-admin provisions all accounts.
    disableSignUp: true,
  },
  user: {
    // Expose role + business assignment on the session user object.
    // input:false prevents these from being set via any client-facing flow.
    additionalFields: {
      role: { type: "string", required: false, input: false },
      businessId: { type: "string", required: false, input: false },
    },
  },
});
