import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { serverGet } from "@/lib/server-api";
import type { Page } from "@/lib/types";
import PrayerForm from "./PrayerForm";

export const metadata: Metadata = { title: "Prayer", description: "Share a prayer request with church leadership." };
export const dynamic = "force-dynamic";

type WallItem = { id: string; name: string; description: string; status: string; createdAt: string };

export default async function PrayerPage() {
  const wall = await serverGet<Page<WallItem>>("/prayer-requests/wall?size=12");
  return (
    <main>
      <PageHeader
        title="Prayer"
        subtitle="Whatever you're facing, you don't have to face it alone. Share your request and our leadership will pray with you."
      />
      <Container className="grid gap-12 py-12 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="font-serif text-2xl font-bold text-navy">Submit a prayer request</h2>
          <p className="mt-1 text-gray-600">
            Requests are private and seen only by the Pastor and church leadership, unless you choose to share yours on the prayer wall.
          </p>
          <div className="mt-6">
            <PrayerForm />
          </div>
        </section>
        <aside>
          <h2 className="font-serif text-2xl font-bold text-navy">Prayer wall</h2>
          <p className="mt-1 text-sm text-gray-600">Requests people chose to share, so we can stand together in prayer.</p>
          <ul className="mt-4 space-y-3">
            {wall && wall.items.length > 0 ? (
              wall.items.map((p) => (
                <li key={p.id} className="rounded-xl border border-gray-200 p-4">
                  <p className="whitespace-pre-line text-gray-800">{p.description}</p>
                  <p className="mt-2 text-xs text-gray-500">
                    {p.name} &middot; {formatDate(p.createdAt)}
                    {p.status === "PRAYED_FOR" && <span className="ml-2 font-semibold text-gold">Prayed for &#10003;</span>}
                  </p>
                </li>
              ))
            ) : (
              <li className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">No shared requests right now.</li>
            )}
          </ul>
        </aside>
      </Container>
    </main>
  );
}
