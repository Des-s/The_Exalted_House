import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PhotoGallery from "@/components/PhotoGallery";
import { Container, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { serverGet } from "@/lib/server-api";
import type { AlbumDetail } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: { id: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await serverGet<AlbumDetail>(`/media/albums/${params.id}`);
  if (!d) return { title: "Album" };
  return {
    title: d.album.title,
    description: d.album.description ?? `${d.album.photoCount} photos`,
    openGraph: { images: d.album.coverPhoto ? [d.album.coverPhoto] : undefined },
  };
}

export default async function AlbumPage({ params }: Props) {
  const d = await serverGet<AlbumDetail>(`/media/albums/${params.id}`);
  if (!d) notFound();
  const { album, photos } = d;
  return (
    <main>
      <PageHeader title={album.title} subtitle={album.description ?? undefined}>
        <p className="mt-3 text-sm text-gray-600">
          {album.category}
          {album.eventDate && <> &middot; {formatDate(album.eventDate)}</>} &middot; {photos.length} photo{photos.length === 1 ? "" : "s"}
        </p>
        <Link href="/media" className="mt-2 inline-block text-sm text-navy underline">
          &larr; All albums
        </Link>
      </PageHeader>
      <Container className="py-10">
        <PhotoGallery photos={photos} emptyText="No photos in this album yet." />
      </Container>
    </main>
  );
}
