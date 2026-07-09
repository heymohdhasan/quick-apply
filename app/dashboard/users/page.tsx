import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { UsersManager, type UserRow } from "@/components/dashboard/users-manager";

export default async function UsersPage(props: {
  searchParams: Promise<{ business?: string }>;
}) {
  const { business: businessFilter } = await props.searchParams;
  const session = await getServerSession();
  if (!session) redirect("/login");

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const backHref = isSuperAdmin ? "/dashboard/admin" : "/dashboard";

  let userRows: UserRow[] = [];
  let businesses: { id: string; name: string }[] = [];
  let fixedBusinessName: string | null = null;

  if (isSuperAdmin) {
    const [users, biz] = await Promise.all([
      prisma.user.findMany({
        orderBy: [{ role: "asc" }, { createdAt: "desc" }],
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          businessId: true,
          business: { select: { name: true } },
        },
      }),
      prisma.business.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
    ]);
    userRows = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      businessId: u.businessId,
      businessName: u.business?.name ?? null,
    }));
    businesses = biz;
  } else {
    const businessId = session.user.businessId;
    if (businessId) {
      const [users, biz] = await Promise.all([
        prisma.user.findMany({
          where: { businessId, role: "ADMIN" },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            businessId: true,
          },
        }),
        prisma.business.findUnique({
          where: { id: businessId },
          select: { name: true },
        }),
      ]);
      fixedBusinessName = biz?.name ?? null;
      userRows = users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        businessId: u.businessId,
        businessName: fixedBusinessName,
      }));
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader
        title="Users"
        subtitle={
          isSuperAdmin
            ? "Manage all users"
            : fixedBusinessName
            ? `Admins for ${fixedBusinessName}`
            : undefined
        }
        backHref={backHref}
        showUsersLink={false}
        userName={session.user.name}
      />
      <main className="p-6">
        {!isSuperAdmin && !session.user.businessId ? (
          <div className="mx-auto max-w-3xl rounded-lg border border-border bg-card p-8 text-center">
            <p className="font-medium">No business assigned</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Your account isn&apos;t linked to a business, so there are no
              users to manage. Contact your super-admin.
            </p>
          </div>
        ) : (
          <UsersManager
            role={isSuperAdmin ? "SUPER_ADMIN" : "ADMIN"}
            currentUserId={session.user.id}
            users={userRows}
            businesses={businesses}
            fixedBusinessName={fixedBusinessName}
            initialBusinessFilter={isSuperAdmin ? businessFilter : undefined}
          />
        )}
      </main>
    </div>
  );
}
