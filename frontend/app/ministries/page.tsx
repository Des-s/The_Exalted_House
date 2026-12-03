import type { Metadata } from "next";
import { MinistryCard } from "@/components/Cards";
import { Container, Empty, PageHeader } from "@/components/ui";
import { serverGet } from "@/lib/server-api";
import type { Ministry } from "@/lib/types";

export const metadata: Metadata = { title: "Ministries", description: "Find a place to belong and serve." };
export const dynamic = "force-dynamic";

export default async function MinistriesPage() {
  const ministries = await serverGet<Ministry[]>("/ministries");
  return (
    <main>
      <PageHeader title="Ministries" subtitle="There's a place for everyone to belong, grow, and serve." />
      <Container className="py-12">
        {ministries && ministries.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {ministries.map((m) => (
              <MinistryCard key={m.id} m={m} />
            ))}
          </div>
        ) : (
          <Empty>Ministry details are coming soon.</Empty>
        )}
      </Container>
    </main>
  );
}
