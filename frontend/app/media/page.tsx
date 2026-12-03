import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import AlbumBrowser from "./AlbumBrowser";
import MediaTabs from "./MediaTabs";

export const metadata: Metadata = { title: "Media", description: "Photo albums from services, conferences and church life." };

export default function MediaPage() {
  return (
    <main>
      <PageHeader title="Media" subtitle="Moments from our church family.">
        <MediaTabs />
      </PageHeader>
      <AlbumBrowser />
    </main>
  );
}
