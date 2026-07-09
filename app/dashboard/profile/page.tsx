import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { ProfileEditor } from "@/components/dashboard/profile-editor";

export default async function ProfilePage() {
  const session = await getServerSession();
  if (!session) redirect("/login");

  const backHref =
    session.user.role === "SUPER_ADMIN" ? "/dashboard/admin" : "/dashboard";

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader
        title="Your profile"
        subtitle={session.user.email}
        backHref={backHref}
        showProfileLink={false}
        userName={session.user.name}
      />
      <main className="p-6">
        <ProfileEditor
          user={{ name: session.user.name, email: session.user.email }}
        />
      </main>
    </div>
  );
}
