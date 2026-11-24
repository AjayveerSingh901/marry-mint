import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import styles from "@/modules/gallery/components/gallery.module.css";
import { UploadPanel } from "@/modules/gallery/components/upload-panel";
import { guestGalleryView } from "@/modules/gallery/server/gallery.service";
import { AppError } from "@/server/http/errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = {
  title: "Share your wedding photos | Marry Mint",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function GuestGalleryPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const view = await guestGalleryView(token).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") return null;
    throw error;
  });
  return (
    <main className={styles.guestPage}>
      <div className={styles.guestBrand}>
        <Brand />
      </div>
      {view ? (
        <section className={styles.guestCard}>
          <p className={styles.weddingName}>{view.name}</p>
          <h1>Share your wedding photos</h1>
          <p>Add your photos to the wedding team’s private gallery.</p>
          {view.storageReady ? (
            <UploadPanel
              base={`/api/public/galleries/${token}`}
              events={view.events}
            />
          ) : (
            <p className={styles.notice}>
              Photo uploads are temporarily unavailable. Try again later.
            </p>
          )}
        </section>
      ) : (
        <section className={styles.guestCard}>
          <h1>Photo uploads are closed</h1>
          <p>
            Guest uploads are closed or this link is unavailable. Ask the
            wedding team for help.
          </p>
        </section>
      )}
    </main>
  );
}
