"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { WorkspaceIcon } from "@/modules/weddings/components/workspace-icon";
import {
  type GalleryEvent,
  moderationStates,
  maxWeddingBytes,
} from "../contracts";
import styles from "./gallery.module.css";
import { galleryRequest, UploadPanel } from "./upload-panel";

type Settings = {
  guestUploadsEnabled: boolean;
  guestViewingEnabled: boolean;
  guestDownloadsEnabled: boolean;
  guestUploadUrl: string | null;
  storageReady: boolean;
};
type Moderation = (typeof moderationStates)[number];
type GalleryPhoto = {
  id: string;
  originalFilename: string;
  eventId: string | null;
  uploaderType: string;
  url: string | null;
  moderation: Moderation;
};
type Event = GalleryEvent & { archived: boolean };
const base = "/app/gallery";

const reviewLabels: Record<Moderation, string> = {
  PENDING: "Pending review",
  APPROVED: "Approved for guests",
  REJECTED: "Rejected",
};

function galleryHref(
  event?: string,
  cursor?: string | null,
  moderation?: Moderation,
) {
  const query = new URLSearchParams();
  if (event) query.set("eventId", event);
  if (cursor) query.set("cursor", cursor);
  if (moderation) query.set("moderation", moderation);
  return query.size ? `${base}?${query}` : base;
}

function PhotoImage({
  photo,
  large = false,
}: {
  photo: GalleryPhoto;
  large?: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  if (!photo.url || attempt > 1)
    return <span className={styles.unavailablePhoto}>Preview unavailable</span>;
  return (
    // biome-ignore lint/performance/noImgElement: Each request must check membership on the uncached media route.
    <img
      className={large ? styles.fullPhoto : styles.thumbnail}
      src={attempt === 0 ? photo.url : `${photo.url}?retry=1`}
      onError={() => setAttempt((value) => value + 1)}
      alt={large ? photo.originalFilename : ""}
      loading={large ? "eager" : "lazy"}
      referrerPolicy="no-referrer"
    />
  );
}

function storageAmount(bytes: number) {
  if (bytes === maxWeddingBytes) return "1 GB";
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(1)} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export function TeamGallery({
  weddingId,
  creator,
  reviewer,
  usage,
  removals,
  settings: initial,
  events,
  photos,
  total,
  filter,
  cursor,
  moderation,
  nextCursor,
}: {
  weddingId: string;
  creator: boolean;
  reviewer: boolean;
  usage: { bytes: number; reserved: number; available: number };
  removals: { id: string; name: string }[];
  settings: Settings;
  events: Event[];
  photos: GalleryPhoto[];
  total: number;
  filter?: string;
  cursor?: string;
  moderation?: Moderation;
  nextCursor: string | null;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [showLink, setShowLink] = useState(false);
  const [photo, setPhoto] = useState<GalleryPhoto | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const uploadDialog = useRef<HTMLDialogElement>(null);
  const photoDialog = useRef<HTMLDialogElement>(null);

  async function updateGuestAccess(
    changes: Partial<
      Pick<
        Settings,
        "guestUploadsEnabled" | "guestViewingEnabled" | "guestDownloadsEnabled"
      >
    >,
  ) {
    setBusy(true);
    setNotice("");
    setShowLink(false);
    try {
      const updated = await galleryRequest<Settings>(
        "/api/gallery/settings",
        "PATCH",
        {
          expectedWeddingId: weddingId,
          ...changes,
        },
      );
      setSettings(updated);
      setNotice("Guest access updated.");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Couldn’t update guest uploads.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function review(decision: "APPROVED" | "REJECTED") {
    if (!photo) return;
    setPhotoError("");
    setPhotoBusy(true);
    try {
      await galleryRequest(`/api/photos/${photo.id}/moderation`, "PATCH", {
        expectedWeddingId: weddingId,
        decision,
      });
      setPhoto({ ...photo, moderation: decision });
      setNotice(
        decision === "APPROVED"
          ? "Photo approved for guest viewing."
          : "Photo kept private.",
      );
      router.refresh();
    } catch (error) {
      setPhotoError(
        error instanceof Error ? error.message : "Couldn’t review this photo.",
      );
    } finally {
      setPhotoBusy(false);
    }
  }

  async function copyLink() {
    if (!settings.guestUploadUrl) return;
    try {
      await navigator.clipboard.writeText(settings.guestUploadUrl);
      setNotice("Guest upload link copied.");
    } catch {
      setShowLink(true);
      setNotice("Select the link to copy it manually.");
    }
  }

  function openUpload() {
    setUploadOpen(true);
    uploadDialog.current?.showModal();
  }

  function viewPhoto(selected: GalleryPhoto) {
    setPhoto(selected);
    setPhotoError("");
    setConfirmDelete(false);
    photoDialog.current?.showModal();
  }

  async function download() {
    if (!photo) return;
    setPhotoError("");
    setPhotoBusy(true);
    try {
      const { url } = await galleryRequest<{ url: string }>(
        `/api/photos/${photo.id}/download`,
        "GET",
      );
      window.location.assign(url);
    } catch (error) {
      setPhotoError(
        error instanceof Error ? error.message : "Couldn’t download the photo.",
      );
    } finally {
      setPhotoBusy(false);
    }
  }

  async function retryRemoval(id: string) {
    setPhotoBusy(true);
    try {
      await galleryRequest(`/api/photos/${id}`, "DELETE");
      setNotice("Photo removed.");
    } catch {
      setNotice("Removal is still pending. Try again later.");
    } finally {
      setPhotoBusy(false);
      router.refresh();
    }
  }

  async function remove() {
    if (!photo) return;
    setPhotoError("");
    setPhotoBusy(true);
    try {
      await galleryRequest(`/api/photos/${photo.id}`, "DELETE");
      photoDialog.current?.close();
      setNotice("Photo removed.");
      router.refresh();
    } catch (error) {
      router.refresh();
      setPhotoError(
        error instanceof Error ? error.message : "Couldn’t remove the photo.",
      );
    } finally {
      setPhotoBusy(false);
    }
  }

  const reviewFilters = (
    <nav className={styles.filters} aria-label="Filter photos by review status">
      {[undefined, ...moderationStates].map((state) => (
        <a
          key={state ?? "all"}
          href={galleryHref(filter, null, state)}
          aria-current={moderation === state ? "page" : undefined}
        >
          {state ? reviewLabels[state] : "All photos"}
        </a>
      ))}
    </nav>
  );

  return (
    <div className={styles.gallery}>
      <header className={styles.heading}>
        <div>
          <h1>Wedding Gallery</h1>
          <p>Photos from your wedding team and guests.</p>
        </div>
        <button
          className="button button-primary"
          type="button"
          disabled={!settings.storageReady}
          onClick={openUpload}
        >
          + Upload photos
        </button>
      </header>
      {!settings.storageReady && (
        <p className={styles.notice}>
          Photo uploads are unavailable until storage is configured.
        </p>
      )}
      <section className={styles.storage} aria-label="Gallery storage">
        <div>
          <strong>{storageAmount(usage.bytes)} of 1 GB used</strong>
          <span>{storageAmount(usage.available)} available</span>
        </div>
        <meter
          min={0}
          max={maxWeddingBytes}
          value={usage.bytes}
          aria-label="Wedding storage used"
        />
        <p>
          {usage.reserved > 0 &&
            `Includes ${storageAmount(usage.reserved)} reserved for uploads. `}
          Photos stay until you delete them.
        </p>
        {removals.map((item) => (
          <div key={item.id}>
            <span>Removal pending for {item.name}</span>
            <button
              type="button"
              className="button button-text"
              disabled={photoBusy}
              onClick={() => retryRemoval(item.id)}
            >
              Retry removal
            </button>
          </div>
        ))}
      </section>
      {creator && (
        <section
          className={styles.guestControl}
          aria-labelledby="gallery-guest-title"
        >
          <div>
            <h2 id="gallery-guest-title">Guest gallery access</h2>
            <p>
              {settings.guestUploadsEnabled
                ? "Anyone with the private link can contribute photos. Admins review photos before sharing them with guests."
                : "Guest uploads are closed."}
            </p>
          </div>
          <div className={styles.permissionControls}>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                role="switch"
                aria-label="Allow guest uploads"
                checked={settings.guestUploadsEnabled}
                aria-checked={settings.guestUploadsEnabled}
                disabled={
                  busy ||
                  (!settings.storageReady && !settings.guestUploadsEnabled)
                }
                onChange={(event) =>
                  updateGuestAccess({
                    guestUploadsEnabled: event.target.checked,
                  })
                }
              />
              Allow guest uploads
            </label>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                role="switch"
                checked={settings.guestViewingEnabled}
                aria-checked={settings.guestViewingEnabled}
                disabled={busy}
                onChange={(event) =>
                  updateGuestAccess({
                    guestViewingEnabled: event.target.checked,
                  })
                }
              />
              Allow guest viewing
            </label>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                role="switch"
                checked={settings.guestDownloadsEnabled}
                aria-checked={settings.guestDownloadsEnabled}
                disabled={busy || !settings.guestViewingEnabled}
                onChange={(event) =>
                  updateGuestAccess({
                    guestDownloadsEnabled: event.target.checked,
                  })
                }
              />
              Allow guest downloads
            </label>
          </div>
          {(settings.guestUploadsEnabled || settings.guestViewingEnabled) && (
            <div className={styles.guestLink}>
              <button
                type="button"
                className="button button-primary"
                onClick={copyLink}
                disabled={busy || !settings.guestUploadUrl}
              >
                Copy private guest link
              </button>
              {showLink && (
                <input
                  readOnly
                  aria-label="Guest upload link"
                  value={settings.guestUploadUrl ?? ""}
                  onFocus={(event) => event.currentTarget.select()}
                />
              )}
            </div>
          )}
        </section>
      )}
      <p className={styles.uploadStatus} role="status">
        {notice}
      </p>
      {reviewFilters}
      <nav className={styles.filters} aria-label="Filter photos by event">
        {[
          { id: undefined, name: "All events" },
          ...events,
          { id: "other", name: "General memories" },
        ].map(({ id, name }) => (
          <a
            key={id ?? "all"}
            href={galleryHref(id, null, moderation)}
            aria-current={filter === id ? "page" : undefined}
          >
            {name}
          </a>
        ))}
      </nav>
      <p className={styles.count}>
        {total} {total === 1 ? "photo" : "photos"}
      </p>
      {photos.length > 0 ? (
        <ul className={styles.photoGrid}>
          {photos.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => viewPhoto(item)}
                aria-label={`View ${item.originalFilename}`}
              >
                <PhotoImage photo={item} />
                <div className={styles.photoInfo}>
                  <strong>{item.originalFilename}</strong>
                  <span>
                    {events.find((event) => event.id === item.eventId)?.name ??
                      "General memories"}
                  </span>
                  <span className={styles.badge}>
                    {item.uploaderType === "GUEST"
                      ? "Guest upload"
                      : "Team upload"}
                  </span>
                  <span className={styles.badge} data-review={item.moderation}>
                    {reviewLabels[item.moderation]}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <section className={styles.empty}>
          <WorkspaceIcon name="gallery" />
          <h2>
            {cursor
              ? "No more photos"
              : moderation
                ? {
                    PENDING: "No photos pending review",
                    APPROVED: "No approved photos yet",
                    REJECTED: "No rejected photos",
                  }[moderation]
                : filter === "other"
                  ? "No general memories yet"
                  : filter
                    ? "No photos for this event"
                    : "No wedding photos yet"}
          </h2>
          <p>
            {cursor
              ? "Return to the first page to see the latest photos."
              : moderation
                ? "Choose another review filter to see more photos."
                : "Upload photos from the wedding or share the private guest upload link."}
          </p>
          {cursor ? (
            <a
              className="button button-text"
              href={galleryHref(filter, null, moderation)}
            >
              First page
            </a>
          ) : (
            <button
              className="button button-primary"
              type="button"
              disabled={!settings.storageReady}
              onClick={openUpload}
            >
              Upload photos
            </button>
          )}
        </section>
      )}
      {photos.length > 0 && (cursor || nextCursor) && (
        <nav className={styles.actions} aria-label="Photo pages">
          {cursor && (
            <a
              className="button button-text"
              href={galleryHref(filter, null, moderation)}
            >
              First page
            </a>
          )}
          {nextCursor && (
            <a
              className="button button-primary"
              href={galleryHref(filter, nextCursor, moderation)}
            >
              Next page
            </a>
          )}
        </nav>
      )}
      <dialog
        ref={uploadDialog}
        className={styles.dialog}
        aria-labelledby="gallery-upload-title"
        onClose={() => setUploadOpen(false)}
      >
        <div className={styles.dialogBody}>
          <header className={styles.heading}>
            <h2 id="gallery-upload-title">Upload photos</h2>
            <button
              type="button"
              className="button button-text"
              onClick={() => uploadDialog.current?.close()}
            >
              Close
            </button>
          </header>
          {uploadOpen && (
            <UploadPanel
              base="/api/photos"
              weddingId={weddingId}
              events={events.filter(({ archived }) => !archived)}
              onUploaded={() => router.refresh()}
            />
          )}
        </div>
      </dialog>
      <dialog
        ref={photoDialog}
        className={styles.dialog}
        aria-labelledby="gallery-photo-title"
        onCancel={(event) => {
          if (photoBusy) event.preventDefault();
        }}
        onClose={() => setPhoto(null)}
      >
        {photo && (
          <div className={styles.dialogBody}>
            <header className={styles.heading}>
              <h2 id="gallery-photo-title">
                {confirmDelete ? "Remove this photo?" : photo.originalFilename}
              </h2>
              <button
                type="button"
                className="button button-text"
                disabled={photoBusy}
                onClick={() => photoDialog.current?.close()}
              >
                Close
              </button>
            </header>
            {confirmDelete ? (
              <p>
                {photo.originalFilename} will be deleted from the wedding
                gallery.
              </p>
            ) : (
              <PhotoImage photo={photo} large />
            )}
            {photoError && (
              <p className={styles.error} role="alert">
                {photoError}
              </p>
            )}
            <div className={styles.actions}>
              {confirmDelete ? (
                <>
                  <button
                    type="button"
                    className="button button-text"
                    disabled={photoBusy}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={styles.removeButton}
                    disabled={photoBusy}
                    onClick={remove}
                  >
                    {photoBusy ? "Removing…" : "Remove photo"}
                  </button>
                </>
              ) : (
                <>
                  {reviewer && photo.moderation !== "APPROVED" && (
                    <button
                      type="button"
                      className="button button-primary"
                      disabled={photoBusy}
                      onClick={() => review("APPROVED")}
                    >
                      Approve for guests
                    </button>
                  )}
                  {reviewer && photo.moderation !== "REJECTED" && (
                    <button
                      type="button"
                      className="button button-text"
                      disabled={photoBusy}
                      onClick={() => review("REJECTED")}
                    >
                      Keep private
                    </button>
                  )}
                  <button
                    type="button"
                    className="button button-primary"
                    disabled={photoBusy || !photo.url}
                    onClick={download}
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    className={styles.removeButton}
                    disabled={photoBusy || !settings.storageReady}
                    onClick={() => setConfirmDelete(true)}
                  >
                    Remove photo
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
