import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import { SuperAdminPanel } from "@/components/dashboard/super-admin-panel";

export default async function SuperAdminPage() {
  const session = await getServerSession();
  if (!session) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const businesses = await prisma.business.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { menuImages: true, admins: true } },
    },
  });

  return (
    <SuperAdminPanel
      userName={session.user.name}
      businesses={businesses.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        published: b.published,
        menuImageCount: b._count.menuImages,
        adminCount: b._count.admins,
      }))}
    />
  );
}
