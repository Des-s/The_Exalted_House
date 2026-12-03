"use client";

import { useEffect, useState } from "react";
import { AlbumCard } from "@/components/Cards";
import { Alert, Container, Empty, Loading, Pagination } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { Album, Page } from "@/lib/types";

export default function AlbumBrowser() {
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<Album> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<string[]>("/media/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const p = new URLSearchParams({ page: String(page), size: "12" });
    if (category) p.set("category", category);
    api<Page<Album>>(`/media/albums?${p}`)
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  }, [category, page]);

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1 text-sm ${active ? "bg-gold text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`;

  return (
    <Container className="py-10">
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        <button className={chip(!category)} onClick={() => (setCategory(""), setPage(0))}>
          All
        </button>
        {categories.map((c) => (
          <button key={c} className={chip(category === c)} onClick={() => (setCategory(c), setPage(0))}>
            {c}
          </button>
        ))}
      </div>
      {error && <Alert>{error}</Alert>}
      {!data && !error && <Loading />}
      {data && data.items.length === 0 && <Empty>No albums here yet.</Empty>}
      {data && data.items.length > 0 && (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((a) => (
              <AlbumCard key={a.id} a={a} />
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </Container>
  );
}
