"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PhotoGallery from "@/components/PhotoGallery";
import { Alert, Empty, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { dailyWordPath, formatDate } from "@/lib/format";
import type { DailyWord, Photo } from "@/lib/types";

export default function SavedPage() {
  const [words, setWords] = useState<DailyWord[] | null>(null);
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<DailyWord[]>("/me/saved-words", { auth: true }).then(setWords).catch((e) => setError(errorMessage(e)));
    api<Photo[]>("/me/favorites", { auth: true }).then(setPhotos).catch((e) => setError(errorMessage(e)));
  }, []);

  return (
    <div className="space-y-10">
      {error && <Alert>{error}</Alert>}
      <section>
        <h2 className="mb-3 font-serif text-xl font-bold text-navy">Saved Daily Words</h2>
        {!words ? (
          <Loading />
        ) : words.length === 0 ? (
          <Empty>
            Tap &ldquo;Save&rdquo; on a <Link href="/daily-word" className="underline">Daily Word</Link> to keep it here.
          </Empty>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {words.map((w) => (
              <li key={w.id}>
                <Link href={dailyWordPath(w.wordDate)} className="block h-full rounded-xl border border-gray-200 p-4 hover:shadow-md">
                  <p className="text-xs font-semibold uppercase text-gold">{formatDate(w.wordDate)}</p>
                  <p className="mt-1 font-serif font-bold text-navy">{w.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm italic text-gray-600">&ldquo;{w.quote}&rdquo;</p>
                  <p className="mt-1 text-xs font-semibold text-gray-500">{w.bibleReference}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="mb-3 font-serif text-xl font-bold text-navy">Favorite photos</h2>
        {!photos ? <Loading /> : <PhotoGallery photos={photos} emptyText="Star photos in the media library to keep them here." />}
      </section>
    </div>
  );
}
