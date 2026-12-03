"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Badge, btn, Empty, Loading, statusTone } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { PrayerStatus } from "@/lib/types";

type Own = { id: string; description: string; anonymous: boolean; shareOnWall: boolean; status: PrayerStatus; createdAt: string };
const LABEL: Record<PrayerStatus, string> = { PENDING: "Received", APPROVED: "Being prayed over", PRAYED_FOR: "Prayed for", ARCHIVED: "Closed" };

export default function MyPrayersPage() {
  const [items, setItems] = useState<Own[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Own[]>("/me/prayer-requests", { auth: true })
      .then(setItems)
      .catch((e) => setError(errorMessage(e)));
  }, []);

  if (!items) return error ? <Alert>{error}</Alert> : <Loading />;
  return (
    <div className="space-y-4">
      <Link href="/prayer" className={btn.primary}>
        New prayer request
      </Link>
      {items.length === 0 ? (
        <Empty>You haven&apos;t submitted any prayer requests while logged in.</Empty>
      ) : (
        <ul className="space-y-3">
          {items.map((p) => (
            <li key={p.id} className="rounded-xl border border-gray-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-gray-500">{formatDate(p.createdAt)}</span>
                <Badge tone={statusTone(p.status)}>{LABEL[p.status]}</Badge>
              </div>
              <p className="mt-2 whitespace-pre-line text-gray-800">{p.description}</p>
              <p className="mt-2 text-xs text-gray-500">
                {p.anonymous ? "Anonymous" : "With your name"} &middot; {p.shareOnWall ? "Shared on prayer wall" : "Private to leadership"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
