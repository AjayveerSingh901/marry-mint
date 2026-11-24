import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eventPageError } from "@/modules/events/server/page-error";
import { TeamGallery } from "@/modules/gallery/components/team-gallery";
import { teamGalleryView } from "@/modules/gallery/server/gallery.service";
import { gallerySession } from "@/modules/gallery/server/http";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { AppError } from "@/server/http/errors";

export const metadata: Metadata = { title: "Wedding Gallery | Marry Mint" };
export const runtime = "nodejs";

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const view = await teamGalleryView(
    await gallerySession(),
    await searchParams,
  ).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "VALIDATION_ERROR")
      redirect("/app/gallery");
    return eventPageError(error);
  });
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="gallery"
    >
      <TeamGallery
        key={view.wedding.id}
        weddingId={view.wedding.id}
        settings={view.settings}
        events={view.events}
        photos={view.photos.data}
        total={view.photos.total}
        filter={view.filters.eventId}
        cursor={view.filters.cursor}
        nextCursor={view.photos.pagination.nextCursor}
      />
    </WorkspaceShell>
  );
}
