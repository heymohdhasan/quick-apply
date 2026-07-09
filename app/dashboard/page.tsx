import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import { getBaseUrl } from "@/lib/base-url";
import { serializeBusiness } from "@/lib/serialize-business";
import { BusinessEditor } from "@/components/dashboard/business-editor";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) redirect("/login");
  if (session.user.role === "SUPER_ADMIN") redirect("/dashboard/admin");

  const businessId = session.user.businessId;
  const business = businessId
    ? await prisma.business.findUnique({
        where: { id: businessId },
        include: { menuImages: { orderBy: { order: "asc" } } },
      })
    : null;

  const baseUrl = await getBaseUrl();

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader title="Your business" userName={session.user.name} />
      <main className="mx-auto max-w-4xl p-6">
        {business ? (
          <BusinessEditor
            business={serializeBusiness(business)}
            publicBaseUrl={baseUrl}
          />
        ) : (
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <p className="font-medium">No business assigned yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Your account isn&apos;t linked to a business. Please contact your
              super-admin.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
