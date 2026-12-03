"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Photo } from "@/lib/types";
import { Empty } from "./ui";

type Tier = "ORIGINAL" | "HIGH" | "OPTIMIZED";
const TIERS: { tier: Tier; label: string; hint: string }[] = [
  { tier: "OPTIMIZED", label: "Optimized", hint: "Smallest file, good on mobile data" },
  { tier: "HIGH", label: "High resolution", hint: "Great for sharing and printing small" },
  { tier: "ORIGINAL", label: "Original", hint: "Full size, largest file" },
];

/** Photo grid with a full-screen viewer: favorite, download (choose size) and share. */
export default function PhotoGallery({ photos: initial, emptyText = "No photos yet." }: { photos: Photo[]; emptyText?: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const [photos, setPhotos] = useState(initial);
  const [open, setOpen] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [showTiers, setShowTiers] = useState(false);

  useEffect(() => setPhotos(initial), [initial]);

  // Server-rendered lists don't know who is logged in: fetch favorite flags in the browser
  useEffect(() => {
    if (!user || initial.length === 0) return;
    api<Photo[]>("/me/favorites", { auth: true })
      .then((favs) => {
        const ids = new Set(favs.map((f) => f.id));
        setPhotos((ps) => ps.map((p) => ({ ...p, favorited: ids.has(p.id) })));
      })
      .catch(() => {});
  }, [user, initial]);

  const close = useCallback(() => {
    setOpen(null);
    setShowTiers(false);
    setMsg("");
  }, []);
  const move = useCallback(
    (d: number) => {
      setOpen((i) => (i === null ? i : (i + d + photos.length) % photos.length));
      setShowTiers(false);
      setMsg("");
    },
    [photos.length]
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, move]);

  function needLogin() {
    router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
  }

  async function toggleFavorite(p: Photo) {
    if (!user) return needLogin();
    const fav = !p.favorited;
    setPhotos((ps) => ps.map((x) => (x.id === p.id ? { ...x, favorited: fav } : x)));
    try {
      await api(`/photos/${p.id}/favorite`, { method: fav ? "POST" : "DELETE", auth: true });
    } catch (err) {
      setPhotos((ps) => ps.map((x) => (x.id === p.id ? { ...x, favorited: !fav } : x)));
      setMsg(errorMessage(err));
    }
  }

  async function download(p: Photo, tier: Tier) {
    if (!user) return needLogin();
    try {
      const { url } = await api<{ url: string }>(`/media/photos/${p.id}/download?tier=${tier}`, { method: "POST", auth: true });
      window.open(url, "_blank", "noopener");
      setShowTiers(false);
    } catch (err) {
      setMsg(errorMessage(err));
    }
  }

  async function share(p: Photo) {
    try {
      if (navigator.share) await navigator.share({ title: p.caption ?? "The Exalted House", url: p.url });
      else {
        await navigator.clipboard.writeText(p.url);
        setMsg("Link copied");
      }
    } catch {
      /* closed */
    }
  }

  if (photos.length === 0) return <Empty>{emptyText}</Empty>;
  const cur = open === null ? null : photos[open];

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p.id} className="group relative aspect-square overflow-hidden rounded-lg bg-gray-100">
            <button type="button" onClick={() => setOpen(i)} className="h-full w-full" aria-label={`Open photo ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.thumbnailUrl} alt={p.caption ?? ""} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
            </button>
            {p.favorited && (
              <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-white/90 px-2 text-gold" aria-label="Favorite">
                &#9733;
              </span>
            )}
          </li>
        ))}
      </ul>

      {cur && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white">
          <div className="flex h-14 shrink-0 items-center justify-between px-4">
            <span className="text-sm text-white/70">
              {open! + 1} / {photos.length}
            </span>
            <button onClick={close} className="h-12 w-12 text-2xl" aria-label="Close viewer" autoFocus>
              &times;
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cur.url} alt={cur.caption ?? ""} className="max-h-full max-w-full object-contain" />
            {photos.length > 1 && (
              <>
                <button onClick={() => move(-1)} className="absolute left-2 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full bg-white/10 text-2xl hover:bg-white/20" aria-label="Previous photo">
                  &#8249;
                </button>
                <button onClick={() => move(1)} className="absolute right-2 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full bg-white/10 text-2xl hover:bg-white/20" aria-label="Next photo">
                  &#8250;
                </button>
              </>
            )}
          </div>
          <div className="shrink-0 space-y-3 p-4">
            {cur.caption && <p className="text-center text-sm">{cur.caption}</p>}
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={() => toggleFavorite(cur)} className="h-11 rounded-lg bg-white/10 px-4 text-sm font-semibold hover:bg-white/20" aria-pressed={cur.favorited}>
                {cur.favorited ? "★ Favorited" : "☆ Favorite"}
              </button>
              <button onClick={() => (user ? setShowTiers((s) => !s) : needLogin())} className="h-11 rounded-lg bg-gold px-4 text-sm font-semibold">
                Download
              </button>
              <button onClick={() => share(cur)} className="h-11 rounded-lg bg-white/10 px-4 text-sm font-semibold hover:bg-white/20">
                Share
              </button>
            </div>
            {showTiers && (
              <div className="mx-auto grid max-w-lg gap-2 sm:grid-cols-3">
                {TIERS.map((t) => (
                  <button key={t.tier} onClick={() => download(cur, t.tier)} className="rounded-lg bg-white/10 p-3 text-left hover:bg-white/20">
                    <span className="block text-sm font-semibold">{t.label}</span>
                    <span className="block text-xs text-white/70">{t.hint}</span>
                  </button>
                ))}
              </div>
            )}
            {!user && <p className="text-center text-xs text-white/60">Log in to favorite and download photos.</p>}
            {msg && (
              <p role="status" className="text-center text-sm text-white/80">
                {msg}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
