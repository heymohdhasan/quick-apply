"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pencil, Trash2, Shield } from "lucide-react";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN";
  businessId: string | null;
  businessName: string | null;
};

type BusinessOption = { id: string; name: string };

const inputCls =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function UsersManager({
  role,
  currentUserId,
  users,
  businesses = [],
  fixedBusinessName,
  initialBusinessFilter,
}: {
  role: "SUPER_ADMIN" | "ADMIN";
  currentUserId: string;
  users: UserRow[];
  businesses?: BusinessOption[];
  fixedBusinessName?: string | null;
  initialBusinessFilter?: string;
}) {
  const isSuperAdmin = role === "SUPER_ADMIN";

  // Only honor a business filter that matches a known business.
  const validInitialFilter =
    initialBusinessFilter &&
    businesses.some((b) => b.id === initialBusinessFilter)
      ? initialBusinessFilter
      : "all";

  const [businessFilter, setBusinessFilter] = useState(validInitialFilter);
  const [query, setQuery] = useState("");

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (isSuperAdmin && businessFilter !== "all") {
        if (u.businessId !== businessFilter) return false;
      }
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, isSuperAdmin, businessFilter, query]);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <CreateUserCard
        isSuperAdmin={isSuperAdmin}
        businesses={businesses}
        fixedBusinessName={fixedBusinessName}
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">
            Users ({filteredUsers.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && businesses.length > 0 && (
              <select
                value={businessFilter}
                onChange={(e) => setBusinessFilter(e.target.value)}
                className={`${inputCls} w-auto`}
                aria-label="Filter by business"
              >
                <option value="all">All businesses</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or email"
              className="w-auto"
            />
          </div>
        </div>
        {filteredUsers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {users.length === 0 ? "No users yet." : "No users match your filters."}
          </p>
        ) : (
          <div className="space-y-2">
            {filteredUsers.map((u) => (
              <UserRowItem
                key={u.id}
                user={u}
                isSuperAdmin={isSuperAdmin}
                businesses={businesses}
                isSelf={u.id === currentUserId}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CreateUserCard({
  isSuperAdmin,
  businesses,
  fixedBusinessName,
}: {
  isSuperAdmin: boolean;
  businesses: BusinessOption[];
  fixedBusinessName?: string | null;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "SUPER_ADMIN">("ADMIN");
  const [businessId, setBusinessId] = useState(businesses[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const needsBusiness = isSuperAdmin && role === "ADMIN";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setOk(false);

    const body: Record<string, unknown> = { name, email, password };
    if (isSuperAdmin) {
      body.role = role;
      if (role === "ADMIN") body.businessId = businessId;
    }

    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to create user");
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    setOk(true);
    router.refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add a user</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-name">Name</Label>
              <Input
                id="new-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-email">Email</Label>
              <Input
                id="new-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-password">Password</Label>
              <Input
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
            {isSuperAdmin && (
              <div className="space-y-1.5">
                <Label htmlFor="new-role">Role</Label>
                <select
                  id="new-role"
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as "ADMIN" | "SUPER_ADMIN")
                  }
                  className={inputCls}
                >
                  <option value="ADMIN">Admin</option>
                  <option value="SUPER_ADMIN">Super-admin</option>
                </select>
              </div>
            )}
            {needsBusiness && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="new-business">Business</Label>
                <select
                  id="new-business"
                  value={businessId}
                  onChange={(e) => setBusinessId(e.target.value)}
                  className={inputCls}
                  required
                >
                  <option value="" disabled>
                    Select a business
                  </option>
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {!isSuperAdmin && fixedBusinessName && (
            <p className="text-xs text-muted-foreground">
              New admins are added to <strong>{fixedBusinessName}</strong>.
            </p>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          {ok && <p className="text-sm text-primary">User created.</p>}
          <Button type="submit" disabled={saving}>
            {saving ? "Adding..." : "Add user"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function UserRowItem({
  user,
  isSuperAdmin,
  businesses,
  isSelf,
}: {
  user: UserRow;
  isSuperAdmin: boolean;
  businesses: BusinessOption[];
  isSelf: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(user.role);
  const [businessId, setBusinessId] = useState(user.businessId ?? "");
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancel = () => {
    setEditing(false);
    setName(user.name);
    setEmail(user.email);
    setPassword("");
    setRole(user.role);
    setBusinessId(user.businessId ?? "");
    setError(null);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    const body: Record<string, unknown> = { name, email };
    if (password) body.password = password;
    if (isSuperAdmin) {
      body.role = role;
      if (role === "ADMIN") body.businessId = businessId;
    }
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to save");
      return;
    }
    setEditing(false);
    setPassword("");
    router.refresh();
  };

  const remove = async () => {
    if (!confirm(`Remove ${user.name}? This deletes their account.`)) return;
    setRemoving(true);
    setError(null);
    const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
    setRemoving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to remove");
      return;
    }
    router.refresh();
  };

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium">{user.name}</span>
            <RoleBadge role={user.role} />
            {isSelf && (
              <span className="text-xs text-muted-foreground">(you)</span>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {user.email}
            {user.role === "ADMIN" && user.businessName
              ? ` · ${user.businessName}`
              : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="xs" onClick={() => setEditing(true)}>
            <Pencil className="size-3" /> Edit
          </Button>
          {!isSelf && (
            <Button
              variant="ghost"
              size="xs"
              onClick={remove}
              disabled={removing}
              className="text-destructive"
            >
              <Trash2 className="size-3" /> {removing ? "Removing..." : "Remove"}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Email</Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label>New password</Label>
          <Input
            type="password"
            placeholder="Leave blank to keep"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
          />
        </div>
        {isSuperAdmin && (
          <div className="space-y-1.5">
            <Label>Role</Label>
            <select
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "ADMIN" | "SUPER_ADMIN")
              }
              className={inputCls}
            >
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super-admin</option>
            </select>
          </div>
        )}
        {isSuperAdmin && role === "ADMIN" && (
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Business</Label>
            <select
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
              className={inputCls}
            >
              <option value="" disabled>
                Select a business
              </option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={cancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function RoleBadge({ role }: { role: "SUPER_ADMIN" | "ADMIN" }) {
  const isSuper = role === "SUPER_ADMIN";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
        isSuper
          ? "bg-primary/10 text-primary"
          : "bg-muted text-muted-foreground"
      }`}
    >
      {isSuper && <Shield className="size-2.5" />}
      {isSuper ? "Super-admin" : "Admin"}
    </span>
  );
}
