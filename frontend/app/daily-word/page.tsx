import type { Metadata } from "next";
import Link from "next/link";
import DailyWordCard from "@/components/DailyWordCard";
import { btn, Container, Empty, PageHeader } from "@/components/ui";
import { serverGet } from "@/lib/server-api";
import type { DailyWord } from "@/lib/types";

export const metadata: Metadata = { title: "Daily Word", description: "A Bible verse, quote and devotional for every day." };
export const dynamic = "force-dynamic";

export default async function DailyWordPage() {
  const word = await serverGet<DailyWord>("/daily-words/today");
  return (
    <main>
      <PageHeader title="Daily Word" subtitle="A word from Scripture to carry you through today.">
        <Link href="/daily-word/archive" className={`${btn.outline} mt-6`}>
          Browse the archive
        </Link>
      </PageHeader>
      <Container className="max-w-4xl py-10">
        {word ? <DailyWordCard word={word} full /> : <Empty>Today&apos;s Word hasn&apos;t been posted yet. Please check back soon.</Empty>}
      </Container>
    </main>
  );
}
