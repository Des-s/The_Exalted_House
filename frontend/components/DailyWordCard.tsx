import type { DailyWord } from "@/lib/types";
import { formatDate } from "@/lib/format";
import WordActions from "./WordActions";

/** The large "quote over background" presentation of a Daily Word. */
export default function DailyWordCard({ word, full = false }: { word: DailyWord; full?: boolean }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div
        className="relative bg-navy bg-cover bg-center px-6 py-12 text-center text-white sm:px-12 sm:py-16"
        style={word.backgroundImage ? { backgroundImage: `url("${word.backgroundImage}")` } : undefined}
      >
        <div className="absolute inset-0 bg-navy/70" aria-hidden="true" />
        <div className="relative">
          <p className="text-sm font-semibold uppercase tracking-widest text-gold">{formatDate(word.wordDate, { weekday: "long" })}</p>
          <h3 className="mt-2 font-serif text-xl font-bold sm:text-2xl">{word.title}</h3>
          <blockquote className="mx-auto mt-6 max-w-2xl font-serif text-2xl leading-snug sm:text-3xl">&ldquo;{word.quote}&rdquo;</blockquote>
          <p className="mx-auto mt-6 max-w-2xl italic text-white/90">{word.bibleVerse}</p>
          <p className="mt-2 font-semibold text-gold">{word.bibleReference}</p>
          {word.author && <p className="mt-1 text-sm text-white/70">&mdash; {word.author}</p>}
        </div>
      </div>
      <div className="space-y-6 p-6 sm:p-8">
        {full && word.devotional && (
          <div className="whitespace-pre-line text-lg leading-relaxed text-gray-800">{word.devotional}</div>
        )}
        <WordActions word={word} showReadMore={!full} />
      </div>
    </article>
  );
}
