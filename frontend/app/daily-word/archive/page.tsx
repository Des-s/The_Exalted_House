"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, Container, Empty, Loading, PageHeader, Pagination } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { BIBLE_BOOKS, dailyWordPath, formatDate } from "@/lib/format";
import type { DailyWord, Page } from "@/lib/types";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const control = "h-11 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-navy focus:outline-none";

export default function ArchivePage() {
  const thisYear = new Date().getFullYear();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");
  const [book, setBook] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<DailyWord> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => (setQuery(q), setPage(0)), 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const p = new URLSearchParams({ page: String(page), size: "12" });
    if (query) p.set("q", query);
    if (date) p.set("date", date);
    else if (year) {
      p.set("year", year);
      if (month) p.set("month", month);
    }
    if (book) p.set("book", book);
    api<Page<DailyWord>>(`/daily-words?${p}`)
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  }, [query, year, month, book, date, page]);

  const reset = () => setPage(0);

  return (
    <main>
      <PageHeader title="Daily Word archive" subtitle="Search and revisit previous words." />
      <Container className="py-10">
        <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search words" aria-label="Search" className={`${control} lg:col-span-2`} />
          <select value={year} onChange={(e) => (setYear(e.target.value), setMonth(""), setDate(""), reset())} aria-label="Year" className={control}>
            <option value="">Any year</option>
            {Array.from({ length: 5 }, (_, i) => thisYear - i).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <select value={month} onChange={(e) => (setMonth(e.target.value), reset())} aria-label="Month" className={control} disabled={!year}>
            <option value="">Any month</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <select value={book} onChange={(e) => (setBook(e.target.value), reset())} aria-label="Bible book" className={control}>
            <option value="">Any book</option>
            {BIBLE_BOOKS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-600 lg:col-span-2">
            Exact date
            <input type="date" value={date} onChange={(e) => (setDate(e.target.value), reset())} className={control} />
          </label>
        </div>

        {error && <Alert>{error}</Alert>}
        {!data && !error && <Loading />}
        {data && data.items.length === 0 && <Empty>No words match these filters.</Empty>}
        {data && data.items.length > 0 && (
          <>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((w) => (
                <li key={w.id}>
                  <Link href={dailyWordPath(w.wordDate)} className="block h-full rounded-xl border border-gray-200 bg-white p-5 hover:shadow-md">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gold">{formatDate(w.wordDate, { weekday: "short" })}</p>
                    <h2 className="mt-1 font-serif text-lg font-bold text-navy">{w.title}</h2>
                    <p className="mt-2 line-clamp-3 font-serif italic text-gray-700">&ldquo;{w.quote}&rdquo;</p>
                    <p className="mt-2 text-sm font-semibold text-gray-500">{w.bibleReference}</p>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          </>
        )}
      </Container>
    </main>
  );
}
