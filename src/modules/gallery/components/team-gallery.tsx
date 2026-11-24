"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { WorkspaceIcon } from "@/modules/weddings/components/workspace-icon";
import type { GalleryEvent } from "../contracts";
import styles from "./gallery.module.css";
import { galleryRequest, UploadPanel } from "./upload-panel";

type Settings = {
  guestUploadsEnabled: boolean;
  guestUploadUrl: string | null;
  storageReady: boolean;
};
type GalleryPhoto = {
  id: string;
  originalFilename: string;
  eventId: string | null;
  uploaderType: string;
  url: string | null;
};
type Event = GalleryEvent & { archived: boolean };
const base = "/app/gallery";

function galleryHref(event?: string, cursor?: string | null) {
  const query = new URLSearchParams();
  if (event) query.set("eventId", event);
  if (cursor) query.set("cursor", cursor);
  return query.size ? `${base}?${query}` : base;
}

function PhotoImage({
  photo,
  large = false,
}: {
  photo: GalleryPhoto;
  large?: boolean;
}) {
  if (!photo.url)
    return <span className={styles.unavailablePhoto}>Preview unavailable</span>;
  return (
    // biome-ignore lint/performance/noImgElement: Fetch private, short-lived photo URLs directly from R2.
    <img
      className={large ? styles.fullPhoto : styles.thumbnail}
      src={photo.url}
      alt={large ? photo.originalFilename : ""}
      loading={large ? "eager" : "lazy"}
      referrerPolicy="no-referrer"
    />
  );
}

export function TeamGallery({
  weddingId,
  settings: initial,
  events,
  photos,
  total,
  filter,
  cursor,
  nextCursor,
}: {
  weddingId: string;
  settings: Settings;
  events: Event[];
  photos: GalleryPhoto[];
  total: number;
  filter?: string;
  cursor?: string;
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

  async function toggleGuestUploads(enabled: boolean) {
    setBusy(true);
    setNotice("");
    setShowLink(false);
    try {
      const updated = await galleryRequest<Settings>(
        "/api/gallery/settings",
        "PATCH",
        { expectedWeddingId: weddingId, guestUploadsEnabled: enabled },
      );
      setSettings(updated);
      setNotice(
        updated.guestUploadsEnabled
          ? "Guest uploads enabled."
          : "Guest uploads closed.",
      );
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
      setPhotoError(
        error instanceof Error ? error.message : "Couldn’t remove the photo.",
      );
    } finally {
      setPhotoBusy(false);
    }
  }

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
      <section
        className={styles.guestControl}
        aria-labelledby="gallery-guest-title"
      >
        <div>
          <h2 id="gallery-guest-title">Allow guest uploads</h2>
          <p>
            {settings.guestUploadsEnabled
              ? "Anyone with the private link can contribute photos from their phone."
              : "Guest uploads are closed. Photos you already received stay in your gallery."}
          </p>
        </div>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            role="switch"
            aria-label="Allow guest uploads"
            checked={settings.guestUploadsEnabled}
            aria-checked={settings.guestUploadsEnabled}
            disabled={
              busy || (!settings.storageReady && !settings.guestUploadsEnabled)
            }
            onChange={(event) => toggleGuestUploads(event.target.checked)}
          />
          {settings.guestUploadsEnabled ? "On" : "Off"}
        </label>
        {settings.guestUploadsEnabled && (
          <div className={styles.guestLink}>
            <button
              type="button"
              className="button button-primary"
              onClick={copyLink}
              disabled={busy || !settings.guestUploadUrl}
            >
              Copy guest upload link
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
      <p className={styles.uploadStatus} role="status">
        {notice}
      </p>
      <nav className={styles.filters} aria-label="Filter photos by event">
        {[
          { id: undefined, name: "All photos" },
          ...events,
          { id: "other", name: "General memories" },
        ].map(({ id, name }) => (
          <a
            key={id ?? "all"}
            href={galleryHref(id)}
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
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <section className={styles.empty}>
          <WorkspaceIcon name="gallery" />
          <h2>{filter ? "No photos here yet" : "No wedding photos yet"}</h2>
          <p>
            {cursor
              ? "Return to the first page to see the latest photos."
              : "Upload photos from the wedding or share the private guest upload link."}
          </p>
          {cursor ? (
            <a className="button button-text" href={galleryHref(filter)}>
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
            <a className="button button-text" href={galleryHref(filter)}>
              First page
            </a>
          )}
          {nextCursor && (
            <a
              className="button button-primary"
              href={galleryHref(filter, nextCursor)}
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
