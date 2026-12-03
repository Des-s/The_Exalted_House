"use client";

import { useCallback, useEffect, useState } from "react";
import CrudManager from "@/components/CrudManager";
import { Badge } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Sermon, SermonCategory } from "@/lib/types";

export default function ManageSermonsPage() {
  const [categories, setCategories] = useState<SermonCategory[]>([]);
  useEffect(() => {
    api<SermonCategory[]>("/sermons/categories").then(setCategories).catch(() => {});
  }, []);
  const listPath = useCallback((page: number) => `/sermons?manage=true&page=${page}&size=20`, []);

  return (
    <CrudManager<Sermon>
      noun="sermon"
      listPath={listPath}
      basePath="/sermons"
      fields={[
        { name: "title", label: "Title", type: "text", required: true, full: true },
        { name: "speaker", label: "Speaker", type: "text", required: true },
        { name: "sermonDate", label: "Date", type: "date", required: true },
        {
          name: "categoryId",
          label: "Category",
          type: "select",
          options: [{ value: "", label: "None" }, ...categories.map((c) => ({ value: String(c.id), label: c.name }))],
        },
        { name: "bibleReference", label: "Bible reference", type: "text" },
        { name: "videoUrl", label: "Video link (YouTube)", type: "url", full: true },
        { name: "audioUrl", label: "Audio link (MP3)", type: "url" },
        { name: "notesUrl", label: "Notes link (PDF or doc)", type: "url" },
        { name: "description", label: "Description", type: "textarea" },
        { name: "thumbnailUrl", label: "Thumbnail (optional; YouTube's is used otherwise)", type: "image", folder: "sermons" },
        { name: "published", label: "Published (visible to everyone)", type: "checkbox" },
      ]}
      empty={{
        title: "", speaker: "", sermonDate: new Date().toISOString().slice(0, 10), categoryId: "", bibleReference: "",
        videoUrl: "", audioUrl: "", notesUrl: "", description: "", thumbnailUrl: "", published: true,
      }}
      toForm={(s) => ({
        title: s.title, speaker: s.speaker, sermonDate: s.sermonDate, categoryId: s.categoryId ? String(s.categoryId) : "",
        bibleReference: s.bibleReference ?? "", videoUrl: s.videoUrl ?? "", audioUrl: s.audioUrl ?? "", notesUrl: s.notesUrl ?? "",
        description: s.description ?? "", thumbnailUrl: s.thumbnailUrl ?? "", published: s.published,
      })}
      toBody={(v) => ({ ...v, categoryId: v.categoryId ? Number(v.categoryId) : null })}
      row={(s) => (
        <div>
          <p className="font-semibold text-navy">
            {s.title} {!s.published && <Badge>Draft</Badge>}
          </p>
          <p className="text-sm text-gray-500">
            {s.speaker} &middot; {formatDate(s.sermonDate)} {s.categoryName && <>&middot; {s.categoryName}</>}
          </p>
        </div>
      )}
    />
  );
}
