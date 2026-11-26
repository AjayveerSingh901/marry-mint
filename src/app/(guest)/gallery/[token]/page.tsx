import type { Metadata } from "next";
import { redirect } from "next/navigation";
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
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ eventId?: string; cursor?: string }>;
}) {
  const { token } = await params;
  const base = `/gallery/${token}`;
  const view = await guestGalleryView(token, await searchParams).catch(
    (error: unknown) => {
      if (error instanceof AppError && error.code === "NOT_FOUND") return null;
      if (error instanceof AppError && error.code === "VALIDATION_ERROR")
        redirect(base);
      throw error;
    },
  );
  function galleryHref(event?: string, cursor?: string | null) {
    const params = new URLSearchParams();
    if (event) params.set("eventId", event);
    if (cursor) params.set("cursor", cursor);
    return params.size ? `${base}?${params}` : base;
  }
  return (
    <main className={styles.guestPage}>
      <div className={styles.guestBrand}>
        <Brand />
      </div>
      {view ? (
        <section className={styles.guestCard}>
          <p className={styles.weddingName}>{view.name}</p>
          <h1>
            {view.uploads ? "Share your wedding photos" : "Wedding memories"}
          </h1>
          <p>
            {view.uploads
              ? "Add photos for the wedding team to review before sharing with guests."
              : "Guest uploads are closed."}
          </p>
          {view.uploads &&
            (view.storageReady ? (
              <UploadPanel
                base={`/api/public/galleries/${token}`}
                events={view.events}
              />
            ) : (
              <p className={styles.notice}>
                Photo uploads are temporarily unavailable. Try again later.
              </p>
            ))}
          {view.photos && (
            <section
              className={styles.approvedGallery}
              aria-labelledby="approved-photos"
            >
              <header>
                <h2 id="approved-photos">Approved guest gallery</h2>
                <p>
                  {view.photos.total}{" "}
                  {view.photos.total === 1 ? "photo" : "photos"}
                </p>
              </header>
              <nav
                className={styles.filters}
                aria-label="Filter approved photos"
              >
                {[
                  { id: undefined, name: "All photos" },
                  ...view.events,
                  { id: "other", name: "General memories" },
                ].map(({ id, name }) => (
                  <a
                    key={id ?? "all"}
                    href={galleryHref(id)}
                    aria-current={
                      id === view.filters.eventId ? "page" : undefined
                    }
                  >
                    {name}
                  </a>
                ))}
              </nav>
              {view.photos.data.length > 0 ? (
                <ul className={styles.photoGrid}>
                  {view.photos.data.map(({ id, url, eventId }) => (
                    <li key={id} className={styles.guestPhoto}>
                      {url && (
                        <a href={url} aria-label="Open wedding photo">
                          {/* biome-ignore lint/performance/noImgElement: Render private app media without a public optimizer URL. */}
                          <img
                            src={url}
                            alt=""
                            className={styles.thumbnail}
                            loading="lazy"
                          />
                        </a>
                      )}
                      <div className={styles.photoInfo}>
                        <span>
                          {view.events.find((event) => event.id === eventId)
                            ?.name ?? "General memories"}
                        </span>
                        {view.downloads && url && (
                          <a
                            className="button button-text"
                            href={`${url}?download=1`}
                          >
                            Download
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No approved photos here yet.</p>
              )}
              {(view.filters.cursor || view.photos.pagination.nextCursor) && (
                <nav
                  className={styles.actions}
                  aria-label="Guest gallery pages"
                >
                  {view.filters.cursor && (
                    <a
                      className="button button-text"
                      href={galleryHref(view.filters.eventId)}
                    >
                      First page
                    </a>
                  )}
                  {view.photos.pagination.nextCursor && (
                    <a
                      className="button button-primary"
                      href={galleryHref(
                        view.filters.eventId,
                        view.photos.pagination.nextCursor,
                      )}
                    >
                      Next page
                    </a>
                  )}
                </nav>
              )}
            </section>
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
