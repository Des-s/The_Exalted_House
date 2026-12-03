import Link from "next/link";
import { AlbumCard, EventCard, MinistryCard, SermonCard } from "@/components/Cards";
import DailyWordCard from "@/components/DailyWordCard";
import NextService from "@/components/NextService";
import PhotoGallery from "@/components/PhotoGallery";
import { btn, Container, Empty, SectionTitle } from "@/components/ui";
import { church } from "@/lib/church";
import { serverGet } from "@/lib/server-api";
import type { Album, Announcement, ChurchEvent, DailyWord, Ministry, Page, Photo, Sermon } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [word, events, sermons, photos, albums, ministries, news] = await Promise.all([
    serverGet<DailyWord>("/daily-words/today"),
    serverGet<Page<ChurchEvent>>("/events?size=4"),
    serverGet<Page<Sermon>>("/sermons?size=1"),
    serverGet<Photo[]>("/media/photos/latest?limit=8"),
    serverGet<Page<Album>>("/media/albums?size=3"),
    serverGet<Ministry[]>("/ministries"),
    serverGet<Page<Announcement>>("/announcements?size=3"),
  ]);
  const latestSermon = sermons?.items[0];

  return (
    <main>
      {/* 1. Hero */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(184,134,59,0.35),transparent_60%)]" aria-hidden="true" />
        <Container className="relative py-20 text-center sm:py-28">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gold">Welcome to</p>
          <h1 className="mt-3 font-serif text-4xl font-bold sm:text-6xl">THE EXALTED HOUSE</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-white/85">{church.tagline}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/plan-a-visit" className={btn.gold}>
              Plan a visit
            </Link>
            <Link href="/sermons" className="inline-flex h-11 items-center justify-center rounded-lg border border-white px-5 text-sm font-semibold text-white hover:bg-white hover:text-navy">
              Watch sermons
            </Link>
          </div>
          <p className="mx-auto mt-12 max-w-2xl font-serif text-sm italic text-white/70">
            &ldquo;{church.motto.text}&rdquo; &mdash; {church.motto.reference}
          </p>
        </Container>
      </section>

      {/* 2. Next service */}
      <Container className="-mt-8 relative">
        <NextService />
      </Container>

      {news && news.items.length > 0 && (
        <Container className="mt-10">
          <div className="rounded-xl border border-gold/40 bg-amber-50 p-5">
            <p className="text-sm font-semibold uppercase tracking-wide text-gold">Announcements</p>
            <ul className="mt-2 space-y-3">
              {news.items.map((a) => (
                <li key={a.id}>
                  <p className="font-semibold text-navy">{a.title}</p>
                  <p className="whitespace-pre-line text-sm text-gray-700">{a.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      )}

      {/* 3. Daily Word */}
      <Container className="mt-16">
        <SectionTitle title="Today's Word" href="/daily-word/archive" linkLabel="Archive" />
        {word ? <DailyWordCard word={word} /> : <Empty>Today&apos;s Word will appear here soon.</Empty>}
      </Container>

      {/* 4. Upcoming events */}
      <Container className="mt-16">
        <SectionTitle title="Upcoming events" href="/events" />
        {events && events.items.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {events.items.map((e) => (
              <EventCard key={e.id} e={e} />
            ))}
          </div>
        ) : (
          <Empty>No upcoming events right now. Check back soon.</Empty>
        )}
      </Container>

      {/* 5. Latest sermon */}
      <Container className="mt-16">
        <SectionTitle title="Latest sermon" href="/sermons" />
        {latestSermon ? (
          <div className="max-w-xl">
            <SermonCard s={latestSermon} />
          </div>
        ) : (
          <Empty>Sermons will be posted here.</Empty>
        )}
      </Container>

      {/* 6. Latest photos */}
      <Container className="mt-16">
        <SectionTitle title="Latest photos" href="/media" linkLabel="View media" />
        {photos && photos.length > 0 ? (
          <PhotoGallery photos={photos} />
        ) : albums && albums.items.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {albums.items.map((a) => (
              <AlbumCard key={a.id} a={a} />
            ))}
          </div>
        ) : (
          <Empty>Church photos will appear here.</Empty>
        )}
      </Container>

      {/* 7. Ministries */}
      {ministries && ministries.length > 0 && (
        <Container className="mt-16">
          <SectionTitle title="Our ministries" href="/ministries" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ministries.slice(0, 6).map((m) => (
              <MinistryCard key={m.id} m={m} />
            ))}
          </div>
        </Container>
      )}

      {/* 8. Prayer */}
      <Container className="mt-16">
        <div className="rounded-2xl bg-gradient-to-r from-navy to-[#2c4170] px-6 py-12 text-center text-white">
          <h2 className="font-serif text-3xl font-bold">Need prayer?</h2>
          <p className="mt-2 text-white/80">We&apos;re here to pray with you.</p>
          <Link href="/prayer" className={`${btn.gold} mt-6`}>
            Submit a prayer request
          </Link>
        </div>
      </Container>
    </main>
  );
}
