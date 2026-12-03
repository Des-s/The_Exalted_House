"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, Badge, btn, Empty, Loading, Pagination } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import type { Page } from "@/lib/types";

type AdminUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  active: boolean;
  roles: string[];
  lastLoginAt: string | null;
  createdAt: string;
};

const ROLES: { name: string; hint: string }[] = [
  { name: "MEMBER", hint: "Member portal (everyone has this)" },
  { name: "MEDIA", hint: "Photo albums and uploads" },
  { name: "PASTOR", hint: "Daily Word and prayer requests" },
  { name: "ADMIN", hint: "Everything, including users and giving" },
];

function UserRow({ u, me, onChange }: { u: AdminUser; me: boolean; onChange: (u: AdminUser) => void }) {
  const [roles, setRoles] = useState<string[]>(u.roles);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dirty = [...roles].sort().join() !== [...u.roles].sort().join();

  async function run(fn: () => Promise<AdminUser>) {
    setBusy(true);
    setError("");
    try {
      const updated = await fn();
      setRoles(updated.roles);
      onChange(updated);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-navy">
          {u.firstName} {u.lastName}
        </span>
        {me && <Badge tone="blue">You</Badge>}
        {!u.active && <Badge tone="red">Deactivated</Badge>}
        <span className="text-sm text-gray-500">{u.email}</span>
        {u.phone && <span className="text-sm text-gray-500">&middot; {u.phone}</span>}
        <span className="ml-auto text-xs text-gray-400">
          Joined {formatDate(u.createdAt)}
          {u.lastLoginAt && <> &middot; last sign-in {formatDate(u.lastLoginAt)}</>}
        </span>
      </div>
      <fieldset className="mt-3 flex flex-wrap gap-x-5 gap-y-2" disabled={busy}>
        <legend className="sr-only">Roles</legend>
        {ROLES.map((r) => (
          <label key={r.name} className="flex items-center gap-2 text-sm" title={r.hint}>
            <input
              type="checkbox"
              className="h-4 w-4 accent-gold"
              checked={roles.includes(r.name)}
              disabled={r.name === "MEMBER" || (me && r.name === "ADMIN")}
              onChange={(e) => setRoles(e.target.checked ? [...roles, r.name] : roles.filter((x) => x !== r.name))}
            />
            {r.name.charAt(0) + r.name.slice(1).toLowerCase()}
          </label>
        ))}
      </fieldset>
      <div className="mt-3 flex flex-wrap gap-2">
        {dirty && (
          <>
            <button className={btn.primary} disabled={busy} onClick={() => run(() => api<AdminUser>(`/admin/users/${u.id}/roles`, { method: "PUT", auth: true, body: { roles } }))}>
              Save roles
            </button>
            <button className={btn.ghost} disabled={busy} onClick={() => setRoles(u.roles)}>
              Undo
            </button>
          </>
        )}
        {!me && (
          <button
            className={btn.ghost}
            disabled={busy}
            onClick={() => {
              if (u.active && !confirm(`Deactivate ${u.firstName}? They will be signed out and unable to sign in.`)) return;
              run(() => api<AdminUser>(`/admin/users/${u.id}/active`, { method: "PUT", auth: true, body: { active: !u.active } }));
            }}
          >
            {u.active ? "Deactivate" : "Reactivate"}
          </button>
        )}
      </div>
      {error && <Alert>{error}</Alert>}
    </li>
  );
}

export default function ManageUsersPage() {
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<AdminUser> | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), size: "25" });
    if (q.trim()) params.set("q", q.trim());
    if (role) params.set("role", role);
    api<Page<AdminUser>>(`/admin/users?${params}`, { auth: true })
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  }, [q, role, page]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder="Search by name or email"
          aria-label="Search users"
          className="h-10 flex-1 rounded-lg border border-gray-300 px-3 text-sm"
        />
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(0);
          }}
          aria-label="Role"
          className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm"
        >
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r.name} value={r.name}>
              {r.name.charAt(0) + r.name.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>
      {error && <Alert>{error}</Alert>}
      {!data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty>No users match.</Empty>
      ) : (
        <ul className="space-y-3">
          {data.items.map((u) => (
            <UserRow
              key={u.id}
              u={u}
              me={u.id === user?.id}
              onChange={(updated) => setData((d) => d && { ...d, items: d.items.map((x) => (x.id === updated.id ? updated : x)) })}
            />
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}
