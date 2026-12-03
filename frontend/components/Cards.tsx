import Link from "next/link";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Album, ChurchEvent, Ministry, Sermon } from "@/lib/types";
import { ImagePlaceholder } from "./ui";

/* eslint-disable @next/next/no-img-element */

export function SermonCard({ s }: { s: Sermon }) {
  const ytId = s.videoUrl?.match(/(?:v=|youtu\.be\/|embed\/|live\/)([\w-]{6,})/)?.[1];
  const thumb = s.thumbnailUrl ?? (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null);
  return (
    <Link href={`/sermons/${s.id}`} className="group block overflow-hidden rounded-xl border border-gray-200 bg-white hover:shadow-md">
      {thumb ? (
        <img src={thumb} alt="" loading="lazy" className="aspect-video w-full object-cover" />
      ) : (
        <ImagePlaceholder label={s.title} className="aspect-video w-full" />
      )}
      <div className="p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold">{s.categoryName ?? "Sermon"}</p>
        <h3 className="mt-1 font-serif text-lg font-bold text-navy group-hover:underline">{s.title}</h3>
        <p className="mt-1 text-sm text-gray-600">
          {s.speaker} &middot; {formatDate(s.sermonDate)}
        </p>
        {s.bibleReference && <p className="mt-1 text-sm text-gray-500">{s.bibleReference}</p>}
      </div>
    </Link>
  );
}

export function EventCard({ e }: { e: ChurchEvent }) {
  const start = new Date(e.startDate);
  return (
    <Link href={`/events/${e.id}`} className="group flex gap-4 rounded-xl border border-gray-200 bg-white p-4 hover:shadow-md">
      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-navy text-white">
        <span className="text-xs uppercase">{start.toLocaleString("en-GB", { month: "short", timeZone: "Africa/Accra" })}</span>
        <span className="font-serif text-2xl font-bold leading-none">
          {start.toLocaleString("en-GB", { day: "numeric", timeZone: "Africa/Accra" })}
        </span>
      </div>
      <div className="min-w-0">
        <h3 className="font-serif text-lg font-bold text-navy group-hover:underline">{e.title}</h3>
        <p className="text-sm text-gray-600">{formatDateTime(e.startDate)}</p>
        {e.location && <p className="truncate text-sm text-gray-500">{e.location}</p>}
        {e.registrationRequired && (
          <p className="mt-1 text-xs font-semibold text-gold">
            {e.spotsLeft === null ? "Registration open" : e.spotsLeft > 0 ? `${e.spotsLeft} places left` : "Full: join the waitlist"}
          </p>
        )}
      </div>
    </Link>
  );
}

export function AlbumCard({ a }: { a: Album }) {
  return (
    <Link href={`/media/albums/${a.id}`} className="group block overflow-hidden rounded-xl border border-gray-200 bg-white hover:shadow-md">
      {a.coverPhoto ? (
        <img src={a.coverPhoto} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
      ) : (
        <ImagePlaceholder label={a.title} className="aspect-[4/3] w-full" />
      )}
      <div className="p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold">{a.category}</p>
        <h3 className="mt-1 font-serif text-lg font-bold text-navy group-hover:underline">{a.title}</h3>
        <p className="text-sm text-gray-600">
          {a.photoCount} photo{a.photoCount === 1 ? "" : "s"}
          {a.eventDate && <> &middot; {formatDate(a.eventDate)}</>}
        </p>
      </div>
    </Link>
  );
}

export function MinistryCard({ m }: { m: Ministry }) {
  return (
    <Link href={`/ministries/${m.id}`} className="group block overflow-hidden rounded-xl border border-gray-200 bg-white hover:shadow-md">
      {m.image ? (
        <img src={m.image} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
      ) : (
        <ImagePlaceholder label={m.name} className="aspect-[16/9] w-full" />
      )}
      <div className="p-4">
        <h3 className="font-serif text-lg font-bold text-navy group-hover:underline">{m.name}</h3>
        {m.meetingTime && <p className="text-sm text-gray-600">{m.meetingTime}</p>}
        {m.description && <p className="mt-2 line-clamp-2 text-sm text-gray-500">{m.description}</p>}
      </div>
    </Link>
  );
}
