import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventCard } from "@/components/Cards";
import { Container, Empty, PageHeader } from "@/components/ui";
import { serverGet } from "@/lib/server-api";
import type { ChurchEvent, Ministry, Page } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: { id: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await serverGet<Ministry>(`/ministries/${params.id}`);
  return { title: m?.name ?? "Ministry", description: m?.description ?? undefined };
}

export default async function MinistryPage({ params }: Props) {
  const [m, events] = await Promise.all([
    serverGet<Ministry>(`/ministries/${params.id}`),
    serverGet<Page<ChurchEvent>>(`/events?ministryId=${params.id}&size=6`),
  ]);
  if (!m) notFound();
  return (
    <main>
      <PageHeader title={m.name}>
        <Link href="/ministries" className="mt-3 inline-block text-sm text-navy underline">
          &larr; All ministries
        </Link>
      </PageHeader>
      <Container className="grid gap-10 py-12 lg:grid-cols-[1fr_320px]">
        <div>
          {m.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={m.image} alt="" className="mb-6 aspect-video w-full rounded-xl object-cover" />
          )}
          <p className="whitespace-pre-line text-lg leading-relaxed text-gray-700">{m.description ?? "More details coming soon."}</p>
          <h2 className="mt-10 font-serif text-2xl font-bold text-navy">Upcoming events</h2>
          <div className="mt-4 grid gap-4">
            {events && events.items.length > 0 ? events.items.map((e) => <EventCard key={e.id} e={e} />) : <Empty>No upcoming events for this ministry.</Empty>}
          </div>
        </div>
        <aside className="h-fit space-y-4 rounded-xl bg-gray-50 p-6">
          {m.leaderName && (
            <div>
              <p className="text-sm font-semibold text-gray-500">Led by</p>
              <p className="font-semibold text-navy">{m.leaderName}</p>
            </div>
          )}
          {m.meetingTime && (
            <div>
              <p className="text-sm font-semibold text-gray-500">Meets</p>
              <p className="font-semibold text-navy">{m.meetingTime}</p>
            </div>
          )}
          <Link href="/contact" className="inline-block text-sm font-semibold text-gold underline">
            Ask about joining
          </Link>
        </aside>
      </Container>
    </main>
  );
}
