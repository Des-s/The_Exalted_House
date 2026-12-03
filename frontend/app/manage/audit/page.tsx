"use client";

import { useEffect, useState } from "react";
import { Alert, btn, Empty, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

type Entry = { actor: string; action: string; entityType: string; entityId: string | null; details: string | null; createdAt: string };

const SIZE = 50;

export default function AuditLogPage() {
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<Entry[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setItems(null);
    api<{ items: Entry[] }>(`/admin/audit-logs?page=${page}&size=${SIZE}`, { auth: true })
      .then((d) => setItems(d.items))
      .catch((e) => setError(errorMessage(e)));
  }, [page]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">A record of changes made by staff: publishing, deleting, role changes and similar actions.</p>
      {error && <Alert>{error}</Alert>}
      {!items ? (
        !error && <Loading />
      ) : items.length === 0 ? (
        <Empty>Nothing recorded yet.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-4 py-2 font-medium">When</th>
                <th className="px-4 py-2 font-medium">Who</th>
                <th className="px-4 py-2 font-medium">Action</th>
                <th className="px-4 py-2 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((e, i) => (
                <tr key={`${e.createdAt}-${i}`}>
                  <td className="whitespace-nowrap px-4 py-2 text-gray-500">{formatDateTime(e.createdAt)}</td>
                  <td className="px-4 py-2">{e.actor}</td>
                  <td className="px-4 py-2">
                    <span className="font-medium text-navy">{e.action}</span> <span className="text-gray-500">{e.entityType}</span>
                  </td>
                  <td className="px-4 py-2 text-gray-600">{e.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex justify-center gap-3">
        {page > 0 && (
          <button className={btn.outline} onClick={() => setPage(page - 1)}>
            Newer
          </button>
        )}
        {items && items.length === SIZE && (
          <button className={btn.outline} onClick={() => setPage(page + 1)}>
            Older
          </button>
        )}
      </div>
    </div>
  );
}
