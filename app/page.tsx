import Link from "next/link";
import { getServerSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { QrCode, Share2, Store } from "lucide-react";

export default async function Home() {
  const session = await getServerSession();
  const dashboardHref =
    session?.user.role === "SUPER_ADMIN" ? "/dashboard/admin" : "/dashboard";

  const features = [
    {
      Icon: Store,
      title: "One digital profile",
      body: "Info, contact, WhatsApp, directions, socials and photos — all on a single page.",
    },
    {
      Icon: QrCode,
      title: "Instant QR code",
      body: "Download a QR that opens your public profile. Print it anywhere.",
    },
    {
      Icon: Share2,
      title: "Share one link",
      body: "Works from Google, Instagram bio, flyers, packaging and more.",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-4xl items-center justify-between p-6">
        <span className="font-heading text-lg font-semibold">Quickfolio</span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {session ? (
            <Link href={dashboardHref}>
              <Button size="sm">Dashboard</Button>
            </Link>
          ) : (
            <Link href="/login">
              <Button size="sm">Log in</Button>
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6">
        <section className="py-16 text-center sm:py-24">
          <h1 className="font-heading text-4xl font-bold tracking-tight sm:text-5xl">
            Your business, one shareable link
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            A beautiful public profile for your business — photos, contact,
            directions and socials — plus a QR code, all from a single link.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href={session ? dashboardHref : "/login"}>
              <Button size="lg">
                {session ? "Go to dashboard" : "Get started"}
              </Button>
            </Link>
          </div>
        </section>

        <section className="grid gap-4 pb-20 sm:grid-cols-3">
          {features.map(({ Icon, title, body }) => (
            <div
              key={title}
              className="rounded-xl border border-border bg-card p-5"
            >
              <Icon className="size-5 text-primary" />
              <h3 className="mt-3 font-heading font-medium">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
