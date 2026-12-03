import type { Metadata } from "next";
import Link from "next/link";
import NextService from "@/components/NextService";
import { btn, Container, PageHeader } from "@/components/ui";
import { church, DAYS, formatTime } from "@/lib/church";

export const metadata: Metadata = {
  title: "Plan a visit",
  description: `Service times, location and what to expect at ${church.name}.`,
};

const EXPECT = [
  { q: "What is a service like?", a: "Expect heartfelt worship, prayer, and practical Bible teaching. Sunday services last about two and a half hours." },
  { q: "What should I wear?", a: "Come as you are. You'll see everything from traditional and formal wear to casual clothes." },
  { q: "Is there something for children?", a: "Yes. Our children's ministry runs during the Sunday service in a safe, supervised space." },
  { q: "Where do I park?", a: "Parking is available on site. Ushers will help direct you when you arrive." },
];

export default function PlanAVisitPage() {
  return (
    <main>
      <PageHeader title="Plan a visit" subtitle="We'd love to welcome you. Here's everything you need for your first visit." />
      <Container className="space-y-12 py-12">
        <NextService />

        <section className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-serif text-2xl font-bold text-navy">Service times</h2>
            <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
              {church.services.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <p className="font-semibold text-navy">{s.name}</p>
                    <p className="text-sm text-gray-600">{s.location}</p>
                  </div>
                  <p className="text-right text-sm font-semibold text-gray-800">
                    {DAYS[s.day]}s
                    <br />
                    {formatTime(s.time)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-serif text-2xl font-bold text-navy">Location</h2>
            <address className="mt-4 rounded-xl border border-gray-200 p-5 not-italic text-gray-700">
              <p className="font-semibold text-navy">{church.name}</p>
              <p>{church.address}</p>
              <p>{church.city}</p>
              <p className="mt-3">
                Phone: <a href={`tel:${church.phone.replace(/\s/g, "")}`} className="text-navy underline">{church.phone}</a>
              </p>
              <a href={church.mapUrl} target="_blank" rel="noopener noreferrer" className={`${btn.primary} mt-4`}>
                Open in Google Maps
              </a>
            </address>
          </div>
        </section>

        <section>
          <h2 className="font-serif text-2xl font-bold text-navy">What to expect</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {EXPECT.map((e) => (
              <div key={e.q} className="rounded-xl bg-gray-50 p-5">
                <dt className="font-semibold text-navy">{e.q}</dt>
                <dd className="mt-1 text-gray-600">{e.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="rounded-xl bg-navy p-6 text-center text-white">
          <p className="font-serif text-xl font-bold">Have a question before you come?</p>
          <Link href="/contact" className={`${btn.gold} mt-4`}>
            Contact us
          </Link>
        </div>
      </Container>
    </main>
  );
}
