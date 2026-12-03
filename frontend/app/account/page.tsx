"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EventCard, SermonCard } from "@/components/Cards";
import DailyWordCard from "@/components/DailyWordCard";
import { btn, Empty, SectionTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import type { ChurchEvent, DailyWord, Notification, Page, Sermon } from "@/lib/types";

export default function AccountDashboard() {
  const { logout, hasRole } = useAuth();
  const router = useRouter();
  const [word, setWord] = useState<DailyWord | null | undefined>(undefined);
  const [events, setEvents] = useState<ChurchEvent[]>([]);
  const [sermon, setSermon] = useState<Sermon | null>(null);
  const [notes, setNotes] = useState<{ items: Notification[]; unread: number }>({ items: [], unread: 0 });

  useEffect(() => {
    api<DailyWord | undefined>("/daily-words/today", { auth: true }).then((w) => setWord(w ?? null)).catch(() => setWord(null));
    api<ChurchEvent[]>("/me/events", { auth: true })
      .then((es) => setEvents(es.filter((e) => new Date(e.endDate ?? e.startDate) >= new Date()).slice(0, 4)))
      .catch(() => {});
    api<Page<Sermon>>("/sermons?size=1").then((p) => setSermon(p.items[0] ?? null)).catch(() => {});
    api<{ items: Notification[]; unread: number }>("/me/notifications", { auth: true }).then(setNotes).catch(() => {});
  }, []);

  async function markAllRead() {
    await api("/me/notifications/read-all", { method: "PUT", auth: true }).catch(() => {});
    setNotes((n) => ({ unread: 0, items: n.items.map((i) => ({ ...i, read: true })) }));
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <div className="space-y-10">
        <section>
          <SectionTitle title="Today's Word" href="/daily-word/archive" linkLabel="Archive" />
          {word === undefined ? null : word ? <DailyWordCard word={word} /> : <Empty>Today&apos;s Word isn&apos;t posted yet.</Empty>}
        </section>
        <section>
          <SectionTitle title="My upcoming events" href="/events" linkLabel="All events" />
          {events.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {events.map((e) => (
                <EventCard key={e.id} e={e} />
              ))}
            </div>
          ) : (
            <Empty>You haven&apos;t registered for any upcoming events.</Empty>
          )}
        </section>
        {sermon && (
          <section>
            <SectionTitle title="Latest sermon" href="/sermons" />
            <div className="max-w-md">
              <SermonCard s={sermon} />
            </div>
          </section>
        )}
      </div>

      <aside className="space-y-6">
        <section className="rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-navy">
              Notifications {notes.unread > 0 && <span className="ml-1 rounded-full bg-gold px-2 text-xs text-white">{notes.unread}</span>}
            </h2>
            {notes.unread > 0 && (
              <button onClick={markAllRead} className="text-xs text-navy underline">
                Mark all read
              </button>
            )}
          </div>
          <ul className="mt-3 max-h-96 space-y-3 overflow-y-auto">
            {notes.items.length === 0 && <li className="text-sm text-gray-500">Nothing new.</li>}
            {notes.items.map((n) => (
              <li key={n.id} className={`rounded-lg p-3 text-sm ${n.read ? "bg-white" : "bg-amber-50"}`}>
                <p className="font-semibold text-gray-900">{n.title}</p>
                {n.body && <p className="text-gray-600">{n.body}</p>}
                <p className="mt-1 text-xs text-gray-400">{formatDateTime(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-2">
          <Link href="/give" className={btn.gold}>
            Give tithe or offering
          </Link>
          <Link href="/prayer" className={btn.outline}>
            Submit a prayer request
          </Link>
          <Link href="/media/favorites" className={btn.outline}>
            My favorite photos
          </Link>
          {hasRole("MEDIA", "PASTOR", "ADMIN") && (
            <Link href="/manage" className={btn.primary}>
              Open the management dashboard
            </Link>
          )}
          <button
            className={btn.ghost}
            onClick={async () => {
              await logout();
              router.replace("/");
            }}
          >
            Log out
          </button>
        </section>
      </aside>
    </div>
  );
}
