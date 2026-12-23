"use client";

import { useEffect, useRef, useState } from "react";
import {
  confirmPhotoInput,
  maxPhotoBatch,
  photoInput,
  photoTypes,
  type ConfirmPhotoInput,
  type GalleryEvent,
} from "../contracts";
import styles from "./gallery.module.css";

type Upload = {
  id: number;
  file: File;
  preview: string;
  progress: number;
  state: "queued" | "uploading" | "uploaded" | "failed";
  message?: string;
  confirmation?: ConfirmPhotoInput;
};

class UploadError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

export async function galleryRequest<T>(
  url: string,
  method: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.data)
    throw new UploadError(
      result?.error?.message ?? "Couldn’t complete the request. Try again.",
      result?.error?.code,
    );
  return result.data;
}

function putPhoto(
  url: string,
  file: File,
  progress: (percent: number) => void,
  signal: AbortSignal,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.timeout = 90_000;
    const abort = () => xhr.abort();
    signal.addEventListener("abort", abort, { once: true });
    xhr.addEventListener(
      "loadend",
      () => signal.removeEventListener("abort", abort),
      { once: true },
    );
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable)
        progress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    });
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else
        reject(
          new UploadError(
            "Cloud storage couldn’t accept the photo. Try again.",
          ),
        );
    };
    xhr.onerror =
      xhr.ontimeout =
      xhr.onabort =
        () => reject(new UploadError("Upload interrupted. Try again."));
    xhr.send(file);
  });
}

type UploadTarget =
  | { base: "/api/photos"; weddingId: string }
  | { base: `/api/public/galleries/${string}`; weddingId?: never };

export function UploadPanel({
  base,
  weddingId,
  events,
  onUploaded,
}: UploadTarget & {
  events: GalleryEvent[];
  onUploaded?: () => void;
}) {
  const collection = base === "/api/photos" ? base : `${base}/photos`;
  const [items, setItems] = useState<Upload[]>([]);
  const [eventId, setEventId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const batch = useRef<AbortController | null>(null);
  const previews = useRef(new Set<string>());
  const nextId = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const urls = previews.current;
    return () => {
      batch.current?.abort();
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  function choose(files: FileList | null) {
    if (!files?.length || batch.current) return;
    const urls = previews.current;
    for (const url of urls) URL.revokeObjectURL(url);
    urls.clear();
    const selected = Array.from(files)
      .slice(0, maxPhotoBatch)
      .map((file): Upload => {
        const valid = photoInput.safeParse({
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }).success;
        const preview = valid ? URL.createObjectURL(file) : "";
        if (preview) urls.add(preview);
        return {
          id: nextId.current++,
          file,
          preview,
          progress: 0,
          state: valid ? "queued" : "failed",
          message: valid
            ? undefined
            : "Choose a JPEG, PNG, or WebP photo up to 10 MiB.",
        };
      });
    setItems(selected);
    setMessage(
      files.length > maxPhotoBatch
        ? "The first 20 files were added. Upload the rest in another batch."
        : "",
    );
  }

  function update(id: number, changes: Partial<Upload>) {
    setItems((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    );
  }

  async function upload(selected: Upload[]) {
    if (!selected.length || batch.current) return;
    const controller = new AbortController();
    batch.current = controller;
    setBusy(true);
    setMessage("");
    let completed = 0;
    try {
      for (const item of selected) {
        if (controller.signal.aborted) break;
        let confirmation = item.confirmation;
        update(item.id, {
          state: "uploading",
          progress: confirmation ? 99 : 0,
          message: undefined,
        });
        try {
          if (!confirmation) {
            const info = photoInput.parse({
              filename: item.file.name,
              mimeType: item.file.type,
              sizeBytes: item.file.size,
              eventId: eventId || null,
            });
            const reservation = await galleryRequest<{
              uploadUrl: string;
              objectKey: string;
            }>(
              `${base}/upload-url`,
              "POST",
              weddingId ? { ...info, expectedWeddingId: weddingId } : info,
            );
            const pending = confirmPhotoInput.parse({
              ...info,
              objectKey: reservation.objectKey,
            });
            try {
              if (controller.signal.aborted)
                throw new UploadError("Upload cancelled.");
              await putPhoto(
                reservation.uploadUrl,
                item.file,
                (progress) => update(item.id, { progress }),
                controller.signal,
              );
            } catch (error) {
              // A failed PUT cannot be confirmed by this client. Release its
              // hold now, or let the short reservation expire if offline.
              await galleryRequest(
                `${base}/upload-url`,
                "DELETE",
                pending,
              ).catch(() => undefined);
              throw error;
            }
            confirmation = pending;
            update(item.id, { confirmation });
          }
          if (controller.signal.aborted) break;
          await galleryRequest(collection, "POST", confirmation);
          update(item.id, {
            state: "uploaded",
            progress: 100,
            confirmation: undefined,
          });
          completed++;
        } catch (error) {
          if (controller.signal.aborted) break;
          if (
            error instanceof UploadError &&
            ["UPLOAD_EXPIRED", "UPLOAD_NOT_READY", "INVALID_PHOTO"].includes(
              error.code ?? "",
            )
          )
            confirmation = undefined;
          update(item.id, {
            state: "failed",
            confirmation,
            message:
              error instanceof UploadError
                ? error.message
                : "Couldn’t upload this photo. Check your connection and retry.",
          });
        }
      }
    } finally {
      batch.current = null;
      if (!controller.signal.aborted) {
        setBusy(false);
        if (completed > 0) {
          setMessage(
            base !== "/api/photos"
              ? "Photos received. The wedding team will review them before sharing with guests."
              : completed === 1
                ? "1 photo uploaded."
                : `${String(completed)} photos uploaded.`,
          );
          onUploaded?.();
        }
      }
    }
  }

  const uploaded = items.filter((item) => item.state === "uploaded").length;
  const queued = items.filter((item) => item.state === "queued");
  return (
    <section className={styles.uploadPanel} aria-label="Upload photos">
      <div className={styles.pickPhotos}>
        <button
          className="button button-primary"
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {uploaded > 0 && uploaded === items.length
            ? "Upload more photos"
            : "Add photos"}
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept={photoTypes.join(",")}
          hidden
          disabled={busy}
          onChange={(event) => {
            choose(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
        <p>
          Still JPEG, PNG or WebP. Up to 10 MiB and 64 megapixels per photo, 20
          photos per batch.
        </p>
      </div>
      <label className={styles.field}>
        Wedding event (optional)
        <select
          value={eventId}
          onChange={(event) => setEventId(event.target.value)}
          disabled={busy || items.some((item) => item.confirmation)}
        >
          <option value="">General memories</option>
          {events.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {items.length > 0 && (
        <ul className={styles.uploadList} aria-label="Selected photos">
          {items.map((item) => (
            <li key={item.id}>
              {item.preview && (
                // biome-ignore lint/performance/noImgElement: Local File previews use browser-owned Blob URLs.
                <img src={item.preview} alt="" width={48} height={48} />
              )}
              <div>
                <strong>{item.file.name}</strong>
                {item.state === "uploading" && (
                  <progress
                    value={item.progress}
                    max={100}
                    aria-label={`Uploading ${item.file.name}`}
                  />
                )}
                {item.state === "uploaded" && (
                  <p className={styles.success}>Uploaded</p>
                )}
                {item.message && <p className={styles.error}>{item.message}</p>}
              </div>
              {item.state === "failed" && item.preview && (
                <button
                  type="button"
                  className="button button-text"
                  disabled={busy}
                  onClick={() => upload([item])}
                  aria-label={`Retry ${item.file.name}`}
                >
                  Retry
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <p role="status" className={styles.uploadStatus}>
        {busy
          ? `${String(uploaded)} of ${String(items.length)} uploaded`
          : message}
      </p>
      {queued.length > 0 && (
        <button
          type="button"
          className="button button-primary"
          disabled={busy}
          onClick={() => upload(queued)}
        >
          {busy ? "Uploading…" : "Upload photos"}
        </button>
      )}
    </section>
  );
}
