"use client";

import PhotoGallery from "@/components/PhotoGallery";
import { Alert, Container, Loading, PageHeader } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import type { Photo } from "@/lib/types";
import { useEffect, useState } from "react";
import MediaTabs from "../MediaTabs";

export default function FavoritesPage() {
  const { user } = useRequireAuth();
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    api<Photo[]>("/me/favorites", { auth: true })
      .then(setPhotos)
      .catch((e) => setError(errorMessage(e)));
  }, [user]);

  return (
    <main>
      <PageHeader title="Media" subtitle="Photos you've marked as favorites.">
        <MediaTabs />
      </PageHeader>
      <Container className="py-10">
        {error && <Alert>{error}</Alert>}
        {!photos && !error && <Loading />}
        {photos && <PhotoGallery photos={photos} emptyText="You haven't favorited any photos yet. Tap the star on a photo to save it here." />}
      </Container>
    </main>
  );
}
