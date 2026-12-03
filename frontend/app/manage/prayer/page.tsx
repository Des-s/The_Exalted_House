"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, Badge, btn, Empty, Loading, Pagination, statusTone } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { Page, PrayerStatus } from "@/lib/types";

type StaffPrayer = {
  id: string;
  name: string | null;
  email: string | null;
  description: string;
  anonymous: boolean;
  shareOnWall: boolean;
  fromMember: boolean;
  status: PrayerStatus;
  createdAt: string;
};

const NEXT: Record<PrayerStatus, { to: PrayerStatus; label: string }[]> = {
  PENDING: [
    { to: "APPROVED", label: "Approve" },
    { to: "PRAYED_FOR", label: "Mark prayed for" },
    { to: "ARCHIVED", label: "Archive" },
  ],
  APPROVED: [
    { to: "PRAYED_FOR", label: "Mark prayed for" },
    { to: "ARCHIVED", label: "Archive" },
  ],
  PRAYED_FOR: [{ to: "ARCHIVED", label: "Archive" }],
  ARCHIVED: [{ to: "PENDING", label: "Restore" }],
};

export default function ManagePrayerPage() {
  const [status, setStatus] = useState<string>("PENDING");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<StaffPrayer> | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), size: "25" });
    if (status) params.set("status", status);
    if (q.trim()) params.set("q", q.trim());
    api<Page<StaffPrayer>>(`/prayer-requests?${params}`, { auth: true })
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  }, [status, q, page]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function move(p: StaffPrayer, to: PrayerStatus) {
    setError("");
    try {
      await api(`/prayer-requests/${p.id}/status`, { method: "PUT", auth: true, body: { status: to } });
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Requests are private unless the person chose to share them on the prayer wall; approved shared requests appear there. Marking one
        &ldquo;prayed for&rdquo; notifies the member who sent it.
      </p>
      <div className="flex flex-wrap gap-2">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
          aria-label="Status"
          className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm"
        >
          <option value="">All</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="PRAYED_FOR">Prayed for</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder="Search requests"
          aria-label="Search requests"
          className="h-10 flex-1 rounded-lg border border-gray-300 px-3 text-sm"
        />
      </div>
      {error && <Alert>{error}</Alert>}
      {!data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty>No prayer requests here.</Empty>
      ) : (
        <ul className="space-y-3">
          {data.items.map((p) => (
            <li key={p.id} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold text-navy">{p.anonymous ? "Anonymous" : p.name || "Unnamed"}</span>
                {p.email && (
                  <a href={`mailto:${p.email}`} className="text-gold hover:underline">
                    {p.email}
                  </a>
                )}
                <Badge tone={statusTone(p.status)}>{p.status.replace("_", " ")}</Badge>
                {p.shareOnWall ? <Badge tone="blue">Can share on wall</Badge> : <Badge>Private</Badge>}
                {p.fromMember && <Badge>Member</Badge>}
                <span className="ml-auto text-xs text-gray-400">{formatDateTime(p.createdAt)}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-gray-700">{p.description}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {NEXT[p.status].map((n) => (
                  <button key={n.to} className={btn.ghost} onClick={() => move(p, n.to)}>
                    {n.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}
