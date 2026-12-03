import type { Metadata } from "next";
import Link from "next/link";
import { btn, Container, ImagePlaceholder, PageHeader } from "@/components/ui";
import { church } from "@/lib/church";

export const metadata: Metadata = {
  title: "About us",
  description: `Our story, mission, beliefs and leadership at ${church.name}.`,
};

const SECTIONS = [
  { id: "story", label: "Our Story" },
  { id: "mission", label: "Mission & Vision" },
  { id: "beliefs", label: "What We Believe" },
  { id: "leadership", label: "Leadership" },
];

export default function AboutPage() {
  return (
    <main>
      <PageHeader title="About us" subtitle={church.tagline}>
        <nav className="mt-6 flex flex-wrap gap-2" aria-label="About sections">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-full border border-navy/20 px-4 py-1.5 text-sm text-navy hover:bg-navy hover:text-white">
              {s.label}
            </a>
          ))}
        </nav>
      </PageHeader>

      <Container className="space-y-16 py-12">
        <section id="story" className="scroll-mt-20">
          <h2 className="font-serif text-2xl font-bold text-navy">Our Story</h2>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-gray-700">{church.story}</p>
          <blockquote className="mt-6 max-w-3xl border-l-4 border-gold pl-4 font-serif italic text-gray-700">
            &ldquo;{church.motto.text}&rdquo;
            <footer className="mt-1 not-italic text-gold">{church.motto.reference}</footer>
          </blockquote>
        </section>

        <section id="mission" className="grid scroll-mt-20 gap-6 sm:grid-cols-2">
          <div className="rounded-xl bg-navy p-6 text-white">
            <h2 className="font-serif text-2xl font-bold">Our Mission</h2>
            <p className="mt-3 text-white/85">{church.mission}</p>
          </div>
          <div className="rounded-xl bg-gold p-6 text-white">
            <h2 className="font-serif text-2xl font-bold">Our Vision</h2>
            <p className="mt-3 text-white/90">{church.vision}</p>
          </div>
        </section>

        <section id="beliefs" className="scroll-mt-20">
          <h2 className="font-serif text-2xl font-bold text-navy">What We Believe</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {church.beliefs.map((b) => (
              <div key={b.title} className="rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-navy">{b.title}</h3>
                <p className="mt-1 text-gray-600">{b.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="leadership" className="scroll-mt-20">
          <h2 className="font-serif text-2xl font-bold text-navy">Leadership</h2>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {church.leadership.map((l) => (
              <div key={l.name} className="overflow-hidden rounded-xl border border-gray-200">
                {l.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.image} alt={l.name} className="aspect-square w-full object-cover" />
                ) : (
                  <ImagePlaceholder label={l.role} className="aspect-square w-full" />
                )}
                <div className="p-4">
                  <h3 className="font-serif text-lg font-bold text-navy">{l.name}</h3>
                  <p className="text-sm font-semibold text-gold">{l.role}</p>
                  <p className="mt-2 text-sm text-gray-600">{l.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href="/plan-a-visit" className={btn.primary}>
            Plan a visit
          </Link>
          <Link href="/ministries" className={btn.outline}>
            Explore our ministries
          </Link>
        </div>
      </Container>
    </main>
  );
}
