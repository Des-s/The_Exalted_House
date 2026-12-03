import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DailyWordCard from "@/components/DailyWordCard";
import { Container } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { serverGet } from "@/lib/server-api";
import type { DailyWord } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: { year: string; month: string; day: string } };

function isoDate({ year, month, day }: Props["params"]) {
  return /^\d{4}$/.test(year) && /^\d{2}$/.test(month) && /^\d{2}$/.test(day) ? `${year}-${month}-${day}` : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const date = isoDate(params);
  const w = date ? await serverGet<DailyWord>(`/daily-words/date/${date}`) : null;
  if (!w) return { title: "Daily Word" };
  const graphic = `/daily-word/${params.year}/${params.month}/${params.day}/graphic`;
  return {
    title: `${w.title} (${formatDate(w.wordDate)})`,
    description: `"${w.quote}" ${w.bibleReference}`,
    openGraph: { title: w.title, description: `"${w.quote}" ${w.bibleReference}`, images: [{ url: graphic, width: 1080, height: 1080 }] },
    twitter: { card: "summary_large_image", images: [graphic] },
  };
}

export default async function DailyWordDatePage({ params }: Props) {
  const date = isoDate(params);
  const w = date ? await serverGet<DailyWord>(`/daily-words/date/${date}`) : null;
  if (!w) notFound();
  return (
    <main>
      <Container className="max-w-4xl py-10">
        <div className="mb-6 flex justify-between text-sm">
          <Link href="/daily-word/archive" className="text-navy underline">
            &larr; Archive
          </Link>
          <Link href="/daily-word" className="text-navy underline">
            Today&apos;s Word
          </Link>
        </div>
        <DailyWordCard word={w} full />
      </Container>
    </main>
  );
}
