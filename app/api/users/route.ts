import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { ApiError, errorResponse } from "@/lib/api-error";
import { createUserWithPassword, resolveCreateInput } from "@/lib/users";
import { NextResponse } from "next/server";

// Create a user. Super-admins can create admins (any business) or other
// super-admins; admins can only create admins in their own business.
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => null);
    const input = resolveCreateInput(session.user, body);

    if (input.role === "ADMIN") {
      const business = await prisma.business.findUnique({
        where: { id: input.businessId! },
      });
      if (!business) throw new ApiError(404, "Business not found");
    }

    const existing = await prisma.user.findUnique({
      where: { email: input.email },
    });
    if (existing) {
      throw new ApiError(409, "A user with this email already exists");
    }

    const user = await createUserWithPassword(input);
    return NextResponse.json(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        businessId: user.businessId,
      },
      { status: 201 }
    );
  } catch (e) {
    return errorResponse(e);
  }
}
