import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { btn, Container } from "@/components/ui";
import { formatDate, youtubeEmbed } from "@/lib/format";
import { serverGet } from "@/lib/server-api";
import type { Sermon } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: { id: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await serverGet<Sermon>(`/sermons/${params.id}`);
  if (!s) return { title: "Sermon" };
  return {
    title: s.title,
    description: s.description ?? `${s.speaker}, ${formatDate(s.sermonDate)}`,
    openGraph: { images: s.thumbnailUrl ? [s.thumbnailUrl] : undefined },
  };
}

export default async function SermonPage({ params }: Props) {
  const s = await serverGet<Sermon>(`/sermons/${params.id}`);
  if (!s) notFound();
  const embed = youtubeEmbed(s.videoUrl);

  return (
    <main>
      <Container className="max-w-4xl py-10">
        <Link href="/sermons" className="text-sm text-navy underline">
          &larr; All sermons
        </Link>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-gold">{s.categoryName ?? "Sermon"}</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-navy sm:text-4xl">{s.title}</h1>
        <p className="mt-2 text-gray-600">
          {s.speaker} &middot; {formatDate(s.sermonDate)}
          {s.bibleReference && <> &middot; {s.bibleReference}</>}
        </p>

        {embed ? (
          <div className="mt-8 aspect-video overflow-hidden rounded-xl bg-black">
            <iframe
              src={embed}
              title={s.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          s.videoUrl && (
            <a href={s.videoUrl} target="_blank" rel="noopener noreferrer" className={`${btn.primary} mt-8`}>
              Watch the video
            </a>
          )
        )}

        {s.audioUrl && (
          <div className="mt-6">
            <p className="mb-2 text-sm font-semibold text-navy">Listen</p>
            <audio controls preload="none" src={s.audioUrl} className="w-full">
              <a href={s.audioUrl}>Download the audio</a>
            </audio>
          </div>
        )}

        {s.description && <p className="mt-8 whitespace-pre-line text-lg leading-relaxed text-gray-700">{s.description}</p>}

        {s.notesUrl && (
          <a href={s.notesUrl} target="_blank" rel="noopener noreferrer" className={`${btn.outline} mt-8`}>
            Sermon notes
          </a>
        )}
      </Container>
    </main>
  );
}
