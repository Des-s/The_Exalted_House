"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatMoney } from "@/lib/format";

type Stats = Record<string, number | string> & { givingThisMonthByCategory: { category: string; total: number }[] };

const TILES: { key: string; label: string; href: string; money?: boolean }[] = [
  { key: "members", label: "Active members", href: "/manage/users" },
  { key: "new_members_this_month", label: "New this month", href: "/manage/users" },
  { key: "albums", label: "Albums", href: "/manage/media" },
  { key: "photos", label: "Photos", href: "/manage/media" },
  { key: "photo_downloads", label: "Photo downloads", href: "/manage/media" },
  { key: "sermons", label: "Sermons", href: "/manage/sermons" },
  { key: "upcoming_events", label: "Upcoming events", href: "/manage/events" },
  { key: "daily_words_published", label: "Daily Words published", href: "/manage/daily-words" },
  { key: "daily_words_scheduled", label: "Daily Words scheduled", href: "/manage/daily-words" },
  { key: "pending_prayer_requests", label: "Prayer requests waiting", href: "/manage/prayer" },
  { key: "unhandled_messages", label: "Unread messages", href: "/manage/messages" },
  { key: "giving_this_month", label: "Giving this month", href: "/manage/giving", money: true },
  { key: "giving_all_time", label: "Giving all time", href: "/manage/giving", money: true },
];

export default function ManageOverview() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("ADMIN");
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAdmin) api<Stats>("/admin/stats", { auth: true }).then(setStats).catch((e) => setError(errorMessage(e)));
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {hasRole("MEDIA") && (
          <Link href="/manage/media" className="rounded-xl border border-gray-200 bg-white p-6 hover:shadow-md">
            <p className="font-serif text-lg font-bold text-navy">Media library</p>
            <p className="text-sm text-gray-600">Create albums, upload photos, edit captions, and see download statistics.</p>
          </Link>
        )}
        {hasRole("PASTOR") && (
          <>
            <Link href="/manage/daily-words" className="rounded-xl border border-gray-200 bg-white p-6 hover:shadow-md">
              <p className="font-serif text-lg font-bold text-navy">Daily Word</p>
              <p className="text-sm text-gray-600">Write, schedule, and publish the daily verse, quote, and devotional.</p>
            </Link>
            <Link href="/manage/prayer" className="rounded-xl border border-gray-200 bg-white p-6 hover:shadow-md">
              <p className="font-serif text-lg font-bold text-navy">Prayer requests</p>
              <p className="text-sm text-gray-600">Review requests and mark them as prayed for.</p>
            </Link>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {error && <Alert>{error}</Alert>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {TILES.map((t) => (
          <Link key={t.key} href={t.href} className="rounded-xl border border-gray-200 bg-white p-4 hover:shadow-md">
            <p className="text-sm text-gray-500">{t.label}</p>
            <p className="mt-1 font-serif text-2xl font-bold text-navy tabular-nums">
              {stats ? (t.money ? formatMoney(Number(stats[t.key])) : Number(stats[t.key]).toLocaleString()) : "—"}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
