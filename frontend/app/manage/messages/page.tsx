"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, Badge, btn, Empty, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

type Message = { id: string; name: string; email: string; phone: string | null; subject: string | null; message: string; handled: boolean; createdAt: string };

export default function ManageMessagesPage() {
  const [all, setAll] = useState(false);
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<Message[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<{ items: Message[] }>(`/admin/contact-messages?includeHandled=${all}&page=${page}`, { auth: true })
      .then((d) => setItems(d.items))
      .catch((e) => setError(errorMessage(e)));
  }, [all, page]);

  useEffect(load, [load]);

  async function mark(m: Message, value: boolean) {
    try {
      await api(`/admin/contact-messages/${m.id}/handled?value=${value}`, { method: "PUT", auth: true });
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4 accent-gold"
          checked={all}
          onChange={(e) => {
            setAll(e.target.checked);
            setPage(0);
          }}
        />
        Show handled messages too
      </label>
      {error && <Alert>{error}</Alert>}
      {!items ? (
        <Loading />
      ) : items.length === 0 ? (
        <Empty>{all ? "No messages yet." : "No messages waiting. All caught up."}</Empty>
      ) : (
        <ul className="space-y-3">
          {items.map((m) => (
            <li key={m.id} className={`rounded-xl border bg-white p-4 ${m.handled ? "border-gray-100 opacity-75" : "border-gray-200"}`}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold text-navy">{m.name}</span>
                <a href={`mailto:${m.email}${m.subject ? `?subject=${encodeURIComponent(`Re: ${m.subject}`)}` : ""}`} className="text-gold hover:underline">
                  {m.email}
                </a>
                {m.phone && (
                  <a href={`tel:${m.phone}`} className="text-gray-500 hover:underline">
                    {m.phone}
                  </a>
                )}
                {m.handled && <Badge tone="green">Handled</Badge>}
                <span className="ml-auto text-xs text-gray-400">{formatDateTime(m.createdAt)}</span>
              </div>
              {m.subject && <p className="mt-2 font-semibold text-gray-800">{m.subject}</p>}
              <p className="mt-1 whitespace-pre-line text-gray-700">{m.message}</p>
              <button className={`${btn.ghost} mt-3`} onClick={() => mark(m, !m.handled)}>
                {m.handled ? "Mark as not handled" : "Mark as handled"}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-center gap-3">
        {page > 0 && (
          <button className={btn.outline} onClick={() => setPage(page - 1)}>
            Newer
          </button>
        )}
        {items && items.length === 50 && (
          <button className={btn.outline} onClick={() => setPage(page + 1)}>
            Older
          </button>
        )}
      </div>
    </div>
  );
}
