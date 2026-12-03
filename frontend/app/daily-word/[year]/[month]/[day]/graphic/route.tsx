import { ImageResponse } from "next/og";
import { serverGet } from "@/lib/server-api";
import type { DailyWord } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ctx = { params: { year: string; month: string; day: string } };

/** A 1080x1080 social-media graphic of the day's word (also used as the page's share image). */
export async function GET(req: Request, { params }: Ctx) {
  const { year, month, day } = params;
  if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month) || !/^\d{2}$/.test(day)) {
    return new Response("Not found", { status: 404 });
  }
  const w = await serverGet<DailyWord>(`/daily-words/date/${year}-${month}-${day}`);
  if (!w) return new Response("Not found", { status: 404 });

  const download = new URL(req.url).searchParams.has("download");
  const quoteSize = w.quote.length > 160 ? 48 : w.quote.length > 90 ? 58 : 70;
  const dateLabel = new Date(`${w.wordDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", backgroundColor: "#1B2A4A" }}>
        {w.backgroundImage && (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img src={w.backgroundImage} width={1080} height={1080} style={{ position: "absolute", inset: 0, objectFit: "cover" }} />
        )}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "80px 90px",
            background: "rgba(27, 42, 74, 0.78)",
            color: "white",
            textAlign: "center",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ fontSize: 26, letterSpacing: 8, color: "#B8863B" }}>DAILY WORD</div>
            <div style={{ fontSize: 24, marginTop: 10, opacity: 0.8 }}>{dateLabel}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ fontSize: quoteSize, lineHeight: 1.25, fontWeight: 700 }}>{`“${w.quote}”`}</div>
            <div style={{ fontSize: 30, marginTop: 40, fontStyle: "italic", opacity: 0.9, lineHeight: 1.4 }}>
              {w.bibleVerse.length > 220 ? w.bibleVerse.slice(0, 217) + "..." : w.bibleVerse}
            </div>
            <div style={{ fontSize: 32, marginTop: 20, color: "#B8863B", fontWeight: 700 }}>{w.bibleReference}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ width: 120, height: 3, backgroundColor: "#B8863B", marginBottom: 20 }} />
            <div style={{ fontSize: 30, letterSpacing: 6, fontWeight: 700 }}>THE EXALTED HOUSE</div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1080,
      headers: {
        "Cache-Control": "public, max-age=3600",
        ...(download ? { "Content-Disposition": `attachment; filename="daily-word-${w.wordDate}.png"` } : {}),
      },
    }
  );
}
