"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import { signOut } from "@/lib/auth-client";
import { ThemeToggle } from "@/components/theme-toggle";
import { ChevronDown, User, Users, LogOut } from "lucide-react";

export function DashboardHeader({
  title,
  subtitle,
  backHref,
  showProfileLink = true,
  showUsersLink = true,
  userName,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  showProfileLink?: boolean;
  showUsersLink?: boolean;
  userName?: string;
}) {
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 p-6">
        <div className="min-w-0">
          {backHref && (
            <Link
              href={backHref}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              ← Back
            </Link>
          )}
          <h1 className="truncate font-heading text-xl font-semibold">
            {title}
          </h1>
          {subtitle && (
            <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Menu.Root>
            <Menu.Trigger className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-transparent px-2.5 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-[popup-open]:bg-muted">
              <User className="size-4" />
              <span className="hidden max-w-32 truncate sm:inline">
                {userName || "Account"}
              </span>
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner sideOffset={6} align="end" className="z-50">
                <Menu.Popup className="min-w-44 origin-[var(--transform-origin)] rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none">
                  {showUsersLink && (
                    <Menu.Item
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm outline-none select-none hover:bg-muted data-[highlighted]:bg-muted"
                      onClick={() => router.push("/dashboard/users")}
                    >
                      <Users className="size-4" />
                      Users
                    </Menu.Item>
                  )}
                  {showProfileLink && (
                    <Menu.Item
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm outline-none select-none hover:bg-muted data-[highlighted]:bg-muted"
                      onClick={() => router.push("/dashboard/profile")}
                    >
                      <User className="size-4" />
                      Profile
                    </Menu.Item>
                  )}
                  <Menu.Item
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-destructive outline-none select-none hover:bg-destructive/10 data-[highlighted]:bg-destructive/10"
                    onClick={handleSignOut}
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </div>
    </header>
  );
}
