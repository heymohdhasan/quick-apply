import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import { getBaseUrl } from "@/lib/base-url";
import { serializeBusiness } from "@/lib/serialize-business";
import { BusinessEditor } from "@/components/dashboard/business-editor";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";

export default async function SuperAdminBusinessEditPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  const session = await getServerSession();
  if (!session) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const business = await prisma.business.findUnique({
    where: { id },
    include: { menuImages: { orderBy: { order: "asc" } } },
  });
  if (!business) notFound();

  const baseUrl = await getBaseUrl();

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader
        title={business.name}
        subtitle="Editing as super-admin"
        backHref="/dashboard/admin"
        userName={session.user.name}
      />
      <main className="mx-auto max-w-4xl p-6">
        <BusinessEditor
          business={serializeBusiness(business)}
          publicBaseUrl={baseUrl}
        />
      </main>
    </div>
  );
}
