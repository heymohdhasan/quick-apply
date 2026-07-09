"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardHeader } from "./dashboard-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeSlug } from "@/lib/slug";
import { ExternalLink, Pencil, Users, Trash2 } from "lucide-react";

type Business = {
  id: string;
  name: string;
  slug: string;
  published: boolean;
  menuImageCount: number;
  adminCount: number;
};

export function SuperAdminPanel({
  userName,
  businesses,
}: {
  userName: string;
  businesses: Business[];
}) {
  const router = useRouter();

  // Create business
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const onNameChange = (v: string) => {
    setName(v);
    if (!slugEdited) setSlug(normalizeSlug(v));
  };

  const createBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    const res = await fetch("/api/business", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, slug }),
    });
    setCreating(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setCreateError(data.error || "Failed to create business");
      return;
    }
    setName("");
    setSlug("");
    setSlugEdited(false);
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader title="Super-admin" userName={userName} />

      <main className="mx-auto max-w-4xl space-y-8 p-6">
        <Card>
          <CardHeader>
            <CardTitle>Create a business</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createBusiness} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="biz-name">Business name</Label>
                  <Input
                    id="biz-name"
                    value={name}
                    onChange={(e) => onNameChange(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="biz-slug">Public slug</Label>
                  <Input
                    id="biz-slug"
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(normalizeSlug(e.target.value));
                    }}
                    placeholder="joes-cafe"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Profile will live at /{slug || "your-slug"}
                  </p>
                </div>
              </div>
              {createError && (
                <p className="text-sm text-destructive">{createError}</p>
              )}
              <Button type="submit" disabled={creating}>
                {creating ? "Creating..." : "Create business"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold">
              Businesses ({businesses.length})
            </h2>
            <Link href="/dashboard/users">
              <Button variant="outline" size="sm">
                <Users className="size-4" /> Manage users
              </Button>
            </Link>
          </div>
          {businesses.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No businesses yet. Create one above.
            </p>
          )}
          {businesses.map((b) => (
            <BusinessCard key={b.id} business={b} />
          ))}
        </div>
      </main>
    </div>
  );
}

function BusinessCard({ business }: { business: Business }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [slugInput, setSlugInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canDelete = slugInput === business.slug;

  const cancelDelete = () => {
    setConfirming(false);
    setSlugInput("");
    setError(null);
  };

  const deleteBusiness = async () => {
    if (!canDelete) return;
    setDeleting(true);
    setError(null);
    const res = await fetch(`/api/business/${business.id}`, {
      method: "DELETE",
    });
    setDeleting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to delete business");
      return;
    }
    router.refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {business.name}
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
              business.published
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {business.published ? "Published" : "Draft"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link
            href={`/${business.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            /{business.slug} <ExternalLink className="size-3" />
          </Link>
          <span className="text-muted-foreground">
            {business.menuImageCount} menu image
            {business.menuImageCount === 1 ? "" : "s"}
          </span>
          <span className="text-muted-foreground">
            {business.adminCount} admin{business.adminCount === 1 ? "" : "s"}
          </span>
          <Link
            href={`/dashboard/admin/business/${business.id}`}
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            <Pencil className="size-3" /> Edit details
          </Link>
          <Link
            href={`/dashboard/users?business=${business.id}`}
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            <Users className="size-3" /> Manage users
          </Link>
          {!confirming && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center gap-1 text-destructive hover:opacity-80"
            >
              <Trash2 className="size-3" /> Delete
            </button>
          )}
        </div>

        {confirming && (
          <div className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
            <p className="text-sm">
              This permanently deletes <strong>{business.name}</strong>, its{" "}
              {business.adminCount} admin
              {business.adminCount === 1 ? "" : "s"}, and its{" "}
              {business.menuImageCount} menu image
              {business.menuImageCount === 1 ? "" : "s"}. This cannot be undone.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor={`confirm-${business.id}`}>
                Type <span className="font-mono">{business.slug}</span> to
                confirm
              </Label>
              <Input
                id={`confirm-${business.id}`}
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                placeholder={business.slug}
                autoComplete="off"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={deleteBusiness}
                disabled={!canDelete || deleting}
              >
                {deleting ? "Deleting..." : "Delete business"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={cancelDelete}
                disabled={deleting}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
