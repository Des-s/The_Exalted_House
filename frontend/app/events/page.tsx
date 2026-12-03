import type { Metadata } from "next";
import Link from "next/link";
import { EventCard } from "@/components/Cards";
import { Container, Empty, PageHeader } from "@/components/ui";
import { serverGet } from "@/lib/server-api";
import type { ChurchEvent, Page } from "@/lib/types";

export const metadata: Metadata = { title: "Events", description: "What's happening at The Exalted House." };
export const dynamic = "force-dynamic";

type Props = { searchParams: { past?: string; page?: string } };

export default async function EventsPage({ searchParams }: Props) {
  const past = searchParams.past === "1";
  const page = Math.max(0, Number(searchParams.page ?? 0) || 0);
  const data = await serverGet<Page<ChurchEvent>>(`/events?past=${past}&page=${page}&size=12`);
  const tab = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-semibold ${active ? "bg-navy text-white" : "border border-navy/20 text-navy"}`;

  return (
    <main>
      <PageHeader title="Events" subtitle="Gatherings, conferences, outreaches, and more.">
        <div className="mt-6 flex gap-2">
          <Link href="/events" className={tab(!past)}>
            Upcoming
          </Link>
          <Link href="/events?past=1" className={tab(past)}>
            Past
          </Link>
        </div>
      </PageHeader>
      <Container className="py-10">
        {data && data.items.length > 0 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              {data.items.map((e) => (
                <EventCard key={e.id} e={e} />
              ))}
            </div>
            {data.totalPages > 1 && (
              <nav className="mt-8 flex justify-center gap-3" aria-label="Pagination">
                {page > 0 && (
                  <Link className="text-navy underline" href={`/events?${past ? "past=1&" : ""}page=${page - 1}`}>
                    Previous
                  </Link>
                )}
                {page + 1 < data.totalPages && (
                  <Link className="text-navy underline" href={`/events?${past ? "past=1&" : ""}page=${page + 1}`}>
                    Next
                  </Link>
                )}
              </nav>
            )}
          </>
        ) : (
          <Empty>{past ? "No past events yet." : "No upcoming events right now. Check back soon."}</Empty>
        )}
      </Container>
    </main>
  );
}
