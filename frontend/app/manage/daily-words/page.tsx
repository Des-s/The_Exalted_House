"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import CrudManager, { FormValues } from "@/components/CrudManager";
import { Badge, statusTone } from "@/components/ui";
import { dailyWordPath, formatDate } from "@/lib/format";
import type { DailyWord } from "@/lib/types";

function tomorrow() {
  const d = new Date(Date.now() + 86400000);
  return d.toISOString().slice(0, 10);
}

function Preview({ v }: { v: FormValues }) {
  const bg = String(v.backgroundImage || "");
  return (
    <div className="relative overflow-hidden rounded-xl bg-navy bg-cover bg-center px-6 py-10 text-center text-white" style={bg ? { backgroundImage: `url("${bg}")` } : undefined}>
      <div className="absolute inset-0 bg-navy/70" aria-hidden="true" />
      <div className="relative">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">{v.wordDate ? formatDate(String(v.wordDate), { weekday: "long" }) : "Date"}</p>
        <p className="mt-1 font-serif font-bold">{String(v.title || "Title")}</p>
        <p className="mt-4 font-serif text-xl">&ldquo;{String(v.quote || "Your quote")}&rdquo;</p>
        <p className="mt-3 text-sm italic text-white/90">{String(v.bibleVerse || "Bible verse")}</p>
        <p className="mt-1 text-sm font-semibold text-gold">{String(v.bibleReference || "Reference")}</p>
      </div>
    </div>
  );
}

export default function ManageDailyWordsPage() {
  const [status, setStatus] = useState("");
  const listPath = useCallback((page: number) => `/daily-words/manage?page=${page}&size=30${status ? `&status=${status}` : ""}`, [status]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Set the date and choose <strong>Publish</strong>: a future date is scheduled and goes live automatically at midnight (Ghana time). Drafts stay hidden.
      </p>
      <CrudManager<DailyWord>
        noun="Daily Word"
        listPath={listPath}
        basePath="/daily-words"
        reloadKey={status}
        filters={
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm">
            <option value="">All</option>
            <option value="DRAFT">Drafts</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        }
        fields={[
          { name: "wordDate", label: "Date", type: "date", required: true },
          {
            name: "status",
            label: "Status",
            type: "select",
            options: [
              { value: "DRAFT", label: "Draft" },
              { value: "PUBLISHED", label: "Publish (or schedule, for a future date)" },
              { value: "ARCHIVED", label: "Archived (hidden)" },
            ],
          },
          { name: "title", label: "Title", type: "text", required: true, full: true },
          { name: "quote", label: "Quote", type: "textarea", required: true, rows: 2 },
          { name: "bibleVerse", label: "Bible verse (text)", type: "textarea", required: true, rows: 3 },
          { name: "bibleReference", label: "Bible reference", type: "text", required: true, hint: "Start with the book name, e.g. John 3:16, so the archive can filter by book." },
          { name: "author", label: "Author", type: "text" },
          { name: "devotional", label: "Devotional", type: "textarea", rows: 8 },
          { name: "backgroundImage", label: "Background image", type: "image", folder: "daily-words" },
        ]}
        empty={{ wordDate: tomorrow(), status: "PUBLISHED", title: "", quote: "", bibleVerse: "", bibleReference: "", author: "", devotional: "", backgroundImage: "" }}
        toForm={(w) => ({
          wordDate: w.wordDate,
          status: w.status === "SCHEDULED" ? "PUBLISHED" : w.status,
          title: w.title,
          quote: w.quote,
          bibleVerse: w.bibleVerse,
          bibleReference: w.bibleReference,
          author: w.author ?? "",
          devotional: w.devotional ?? "",
          backgroundImage: w.backgroundImage ?? "",
        })}
        toBody={(v) => v}
        preview={(v) => <Preview v={v} />}
        row={(w) => (
          <div>
            <p className="font-semibold text-navy">
              {formatDate(w.wordDate, { weekday: "short" })}: {w.title}
            </p>
            <p className="truncate text-sm text-gray-500">
              {w.bibleReference} &middot; &ldquo;{w.quote}&rdquo;
            </p>
          </div>
        )}
        rowActions={(w) => (
          <>
            <span className="self-center">
              <Badge tone={statusTone(w.status)}>{w.status}</Badge>
            </span>
            {w.status === "PUBLISHED" && (
              <Link href={dailyWordPath(w.wordDate)} className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold text-gold hover:bg-gold/10">
                View
              </Link>
            )}
          </>
        )}
      />
    </div>
  );
}
