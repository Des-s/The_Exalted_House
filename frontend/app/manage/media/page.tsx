"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import CrudManager, { FormValues } from "@/components/CrudManager";
import { Badge, statusTone } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Album, Photo } from "@/lib/types";

type Stats = { albums: number; photos: number; downloads: number; favorites: number; mostDownloaded: Photo[] };

export default function ManageMediaPage() {
  const [categories, setCategories] = useState<string[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    api<string[]>("/media/categories").then(setCategories).catch(() => {});
    api<Stats>("/media/stats", { auth: true }).then(setStats).catch(() => {});
  }, []);

  const listPath = useCallback((page: number) => `/media/albums?manage=true&page=${page}&size=20${status ? `&status=${status}` : ""}`, [status]);

  return (
    <div className="space-y-8">
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ["Albums", stats.albums],
              ["Photos", stats.photos],
              ["Downloads", stats.downloads],
              ["Favorites", stats.favorites],
            ] as const
          ).map(([l, v]) => (
            <div key={l} className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">{l}</p>
              <p className="font-serif text-2xl font-bold text-navy">{Number(v).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}

      <CrudManager<Album>
        noun="album"
        listPath={listPath}
        basePath="/media/albums"
        reloadKey={status}
        filters={
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm">
            <option value="">All statuses</option>
            <option value="DRAFT">Drafts</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        }
        fields={[
          { name: "title", label: "Title", type: "text", required: true, full: true },
          { name: "category", label: "Category", type: "select", required: true, options: categories.map((c) => ({ value: c, label: c })) },
          { name: "eventDate", label: "Event date", type: "date" },
          { name: "description", label: "Description", type: "textarea", rows: 3 },
          {
            name: "status",
            label: "Status",
            type: "select",
            options: [
              { value: "DRAFT", label: "Draft (hidden)" },
              { value: "PUBLISHED", label: "Published (visible to everyone)" },
              { value: "ARCHIVED", label: "Archived (hidden)" },
            ],
            hint: "Upload photos first, then publish.",
          },
        ]}
        empty={{ title: "", category: categories[0] ?? "Sunday Service", eventDate: "", description: "", status: "DRAFT" }}
        toForm={(a) => ({ title: a.title, category: a.category, eventDate: a.eventDate ?? "", description: a.description ?? "", status: a.status })}
        toBody={(v: FormValues) => ({ ...v, eventDate: v.eventDate || null })}
        row={(a) => (
          <div>
            <Link href={`/manage/media/${a.id}`} className="font-semibold text-navy hover:underline">
              {a.title}
            </Link>
            <p className="text-sm text-gray-500">
              {a.category} &middot; {a.photoCount} photos {a.eventDate && <>&middot; {formatDate(a.eventDate)}</>}
            </p>
          </div>
        )}
        rowActions={(a) => (
          <>
            <span className="self-center">
              <Badge tone={statusTone(a.status)}>{a.status}</Badge>
            </span>
            <Link href={`/manage/media/${a.id}`} className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold text-gold hover:bg-gold/10">
              Photos
            </Link>
          </>
        )}
      />

      {stats && stats.mostDownloaded.length > 0 && (
        <section>
          <h2 className="mb-3 font-serif text-xl font-bold text-navy">Most downloaded</h2>
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {stats.mostDownloaded.map((p) => (
              <li key={p.id} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumbnailUrl} alt={p.caption ?? ""} className="aspect-square w-full rounded-lg object-cover" />
                <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1.5 text-xs text-white">{p.downloadCount}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
