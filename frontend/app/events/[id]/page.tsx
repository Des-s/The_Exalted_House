import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import EventRegister from "@/components/EventRegister";
import { Container } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { serverGet } from "@/lib/server-api";
import type { ChurchEvent, Ministry } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: { id: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await serverGet<ChurchEvent>(`/events/${params.id}`);
  if (!e) return { title: "Event" };
  return { title: e.title, description: e.description ?? undefined, openGraph: { images: e.image ? [e.image] : undefined } };
}

export default async function EventPage({ params }: Props) {
  const e = await serverGet<ChurchEvent>(`/events/${params.id}`);
  if (!e) notFound();
  const ministry = e.ministryId ? await serverGet<Ministry>(`/ministries/${e.ministryId}`) : null;

  return (
    <main>
      <Container className="max-w-4xl py-10">
        <Link href="/events" className="text-sm text-navy underline">
          &larr; All events
        </Link>
        {e.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.image} alt="" className="mt-6 aspect-[21/9] w-full rounded-xl object-cover" />
        )}
        <h1 className="mt-6 font-serif text-3xl font-bold text-navy sm:text-4xl">{e.title}</h1>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
          <div>
            <dl className="space-y-2 text-gray-700">
              <div>
                <dt className="inline font-semibold text-navy">When: </dt>
                <dd className="inline">
                  {formatDateTime(e.startDate)}
                  {e.endDate && <> &ndash; {formatDateTime(e.endDate)}</>}
                </dd>
              </div>
              {e.location && (
                <div>
                  <dt className="inline font-semibold text-navy">Where: </dt>
                  <dd className="inline">{e.location}</dd>
                </div>
              )}
              {ministry && (
                <div>
                  <dt className="inline font-semibold text-navy">Ministry: </dt>
                  <dd className="inline">
                    <Link href={`/ministries/${ministry.id}`} className="underline">
                      {ministry.name}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
            {e.description && <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-gray-700">{e.description}</p>}
          </div>
          <EventRegister event={e} />
        </div>
      </Container>
    </main>
  );
}
