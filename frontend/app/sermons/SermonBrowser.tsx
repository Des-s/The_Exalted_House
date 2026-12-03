"use client";

import { useEffect, useState } from "react";
import { SermonCard } from "@/components/Cards";
import { Alert, Container, Empty, Loading, Pagination } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { Page, Sermon, SermonCategory } from "@/lib/types";

const control = "h-11 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-navy focus:outline-none";

export default function SermonBrowser() {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<Sermon> | null>(null);
  const [categories, setCategories] = useState<SermonCategory[]>([]);
  const [speakers, setSpeakers] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<SermonCategory[]>("/sermons/categories").then(setCategories).catch(() => {});
    api<string[]>("/sermons/speakers").then(setSpeakers).catch(() => {});
  }, []);

  // Debounce typing
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(q);
      setPage(0);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const p = new URLSearchParams({ page: String(page), size: "12" });
    if (query) p.set("q", query);
    if (categoryId) p.set("categoryId", categoryId);
    if (speaker) p.set("speaker", speaker);
    setError("");
    api<Page<Sermon>>(`/sermons?${p}`)
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  }, [query, categoryId, speaker, page]);

  return (
    <Container className="py-10">
      <div className="mb-8 grid gap-3 sm:grid-cols-[1fr_200px_200px]">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by title, speaker or scripture"
          aria-label="Search sermons"
          className={control}
        />
        <select value={categoryId} onChange={(e) => (setCategoryId(e.target.value), setPage(0))} aria-label="Category" className={control}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={speaker} onChange={(e) => (setSpeaker(e.target.value), setPage(0))} aria-label="Speaker" className={control}>
          <option value="">All speakers</option>
          {speakers.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && <Alert>{error}</Alert>}
      {!data && !error && <Loading />}
      {data && data.items.length === 0 && <Empty>No sermons match your search.</Empty>}
      {data && data.items.length > 0 && (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((s) => (
              <SermonCard key={s.id} s={s} />
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </Container>
  );
}
