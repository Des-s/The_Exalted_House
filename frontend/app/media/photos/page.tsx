import type { Metadata } from "next";
import PhotoGallery from "@/components/PhotoGallery";
import { Container, PageHeader } from "@/components/ui";
import { serverGet } from "@/lib/server-api";
import type { Photo } from "@/lib/types";
import MediaTabs from "../MediaTabs";

export const metadata: Metadata = { title: "Latest photos" };
export const dynamic = "force-dynamic";

export default async function PhotosPage() {
  const photos = (await serverGet<Photo[]>("/media/photos/latest?limit=48")) ?? [];
  return (
    <main>
      <PageHeader title="Media" subtitle="The latest photos from across our albums.">
        <MediaTabs />
      </PageHeader>
      <Container className="py-10">
        <PhotoGallery photos={photos} />
      </Container>
    </main>
  );
}
