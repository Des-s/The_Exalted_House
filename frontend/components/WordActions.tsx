"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dailyWordPath } from "@/lib/format";
import type { DailyWord } from "@/lib/types";
import { btn } from "./ui";

/** Save, share and download-graphic buttons for a Daily Word. */
export default function WordActions({ word, showReadMore = false }: { word: DailyWord; showReadMore?: boolean }) {
  const { user } = useAuth();
  const router = useRouter();
  const [saved, setSaved] = useState(word.saved);
  const [msg, setMsg] = useState("");
  const path = dailyWordPath(word.wordDate);

  // Pages render on the server without the visitor's login, so look up "saved" here
  useEffect(() => {
    if (!user) return;
    api<DailyWord>(`/daily-words/${word.id}`, { auth: true })
      .then((w) => setSaved(w.saved))
      .catch(() => {});
  }, [user, word.id]);

  async function toggleSave() {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(path)}`);
      return;
    }
    const next = !saved;
    setSaved(next);
    try {
      await api(`/daily-words/${word.id}/save`, { method: next ? "POST" : "DELETE", auth: true });
      setMsg(next ? "Saved to your account" : "Removed from saved words");
    } catch (err) {
      setSaved(!next);
      setMsg(errorMessage(err));
    }
  }

  async function share() {
    const url = window.location.origin + path;
    const text = `"${word.quote}" ${word.bibleReference}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: word.title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setMsg("Link copied");
    } catch {
      /* user closed the share sheet */
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {showReadMore && (
          <a href={path} className={btn.primary}>
            Read more
          </a>
        )}
        <button type="button" onClick={toggleSave} className={btn.outline} aria-pressed={saved}>
          {saved ? "Saved ✓" : "Save"}
        </button>
        <button type="button" onClick={share} className={btn.outline}>
          Share
        </button>
        <a href={`${path}/graphic?download=1`} className={btn.outline} download>
          Download graphic
        </a>
      </div>
      {msg && (
        <p role="status" className="mt-2 text-sm text-gray-600">
          {msg}
        </p>
      )}
    </div>
  );
}
