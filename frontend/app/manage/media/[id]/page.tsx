"use client";

import Link from "next/link";
import { ChangeEvent, useCallback, useEffect, useState } from "react";
import { Alert, Badge, btn, Empty, Loading, statusTone } from "@/components/ui";
import { api, apiUpload, errorMessage } from "@/lib/api";
import type { AlbumDetail, Photo } from "@/lib/types";

const BATCH = 10; // photos per request, so one bad file or a slow connection doesn't lose the whole upload

export default function ManageAlbumPage({ params }: { params: { id: string } }) {
  const [detail, setDetail] = useState<AlbumDetail | null>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [captions, setCaptions] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    api<AlbumDetail>(`/media/albums/${params.id}`, { auth: true })
      .then((d) => {
        setDetail(d);
        setCaptions(Object.fromEntries(d.photos.map((p) => [p.id, p.caption ?? ""])));
      })
      .catch((e) => setError(errorMessage(e)));
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setError("");
    const failed: string[] = [];
    setProgress({ done: 0, total: files.length });
    for (let i = 0; i < files.length; i += BATCH) {
      const batch = files.slice(i, i + BATCH);
      const form = new FormData();
      form.append("albumId", params.id);
      batch.forEach((f) => form.append("files", f));
      try {
        await apiUpload<Photo[]>("/media/photos", form);
      } catch (err) {
        failed.push(`${batch.map((f) => f.name).join(", ")}: ${errorMessage(err)}`);
      }
      setProgress({ done: Math.min(i + BATCH, files.length), total: files.length });
    }
    setProgress(null);
    if (failed.length) setError("Some photos were not uploaded. " + failed.join(" | "));
    load();
  }

  async function saveCaption(p: Photo) {
    try {
      await api(`/media/photos/${p.id}`, { method: "PUT", auth: true, body: { caption: captions[p.id] } });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function setCover(p: Photo) {
    await api(`/media/photos/${p.id}/cover`, { method: "PUT", auth: true }).catch((e) => setError(errorMessage(e)));
    load();
  }

  async function remove(p: Photo) {
    if (!confirm("Delete this photo?")) return;
    await api(`/media/photos/${p.id}`, { method: "DELETE", auth: true }).catch((e) => setError(errorMessage(e)));
    load();
  }

  async function setStatus(status: string) {
    if (!detail) return;
    const a = detail.album;
    try {
      await api(`/media/albums/${a.id}`, {
        method: "PUT",
        auth: true,
        body: { title: a.title, description: a.description, eventDate: a.eventDate, category: a.category, status },
      });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (!detail) return error ? <Alert>{error}</Alert> : <Loading />;
  const { album, photos } = detail;

  return (
    <div className="space-y-6">
      <Link href="/manage/media" className="text-sm text-navy underline">
        &larr; All albums
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5">
        <div>
          <h2 className="font-serif text-xl font-bold text-navy">{album.title}</h2>
          <p className="text-sm text-gray-500">
            {album.category} &middot; {photos.length} photos &middot; <Badge tone={statusTone(album.status)}>{album.status}</Badge>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {album.status !== "PUBLISHED" ? (
            <button className={btn.gold} onClick={() => setStatus("PUBLISHED")} disabled={photos.length === 0}>
              Publish album
            </button>
          ) : (
            <>
              <Link href={`/media/albums/${album.id}`} className={btn.outline}>
                View live
              </Link>
              <button className={btn.outline} onClick={() => setStatus("DRAFT")}>
                Unpublish
              </button>
            </>
          )}
          <label className={`${btn.primary} cursor-pointer`}>
            {progress ? `Uploading ${progress.done}/${progress.total}...` : "Upload photos"}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={upload} disabled={!!progress} />
          </label>
        </div>
      </div>
      <p className="text-sm text-gray-500">JPG, PNG or WebP, up to 15 MB each. Select many at once for a bulk upload.</p>
      {error && <Alert>{error}</Alert>}

      {photos.length === 0 ? (
        <Empty>No photos yet. Use &ldquo;Upload photos&rdquo; to add some.</Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((p) => (
            <li key={p.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumbnailUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                {album.coverPhoto === p.thumbnailUrl && <span className="absolute left-2 top-2 rounded bg-gold px-2 py-0.5 text-xs font-semibold text-white">Cover</span>}
                <span className="absolute bottom-2 right-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{p.downloadCount} downloads</span>
              </div>
              <div className="space-y-2 p-3">
                <input
                  value={captions[p.id] ?? ""}
                  onChange={(e) => setCaptions((c) => ({ ...c, [p.id]: e.target.value }))}
                  onBlur={() => saveCaption(p)}
                  placeholder="Add a caption"
                  aria-label="Caption"
                  maxLength={500}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                />
                <div className="flex justify-between">
                  <button className={btn.ghost} onClick={() => setCover(p)}>
                    Make cover
                  </button>
                  <button className={btn.danger} onClick={() => remove(p)}>
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
