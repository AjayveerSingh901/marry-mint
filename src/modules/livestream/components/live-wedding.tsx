"use client";

import { type FormEvent, Fragment, useRef, useState } from "react";
import { WorkspaceIcon } from "@/modules/weddings/components/workspace-icon";
import {
  type LivestreamSettings,
  youtubeLinkError,
  youtubeVideoId,
} from "../contracts";
import styles from "./livestream.module.css";
import { LivestreamPlayer } from "./player";

export function LiveWedding({
  weddingId,
  initial,
}: {
  weddingId: string;
  initial: LivestreamSettings;
}) {
  const [settings, setSettings] = useState(initial);
  const [input, setInput] = useState(initial.youtubeUrl ?? "");
  const [editing, setEditing] = useState(!initial.youtubeUrl);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [invalidLink, setInvalidLink] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const videoId = settings.youtubeUrl
    ? youtubeVideoId(settings.youtubeUrl)
    : null;
  const unchanged = input.trim() === settings.youtubeUrl;

  async function update(
    changes: Partial<Pick<LivestreamSettings, "youtubeUrl" | "isEnabled">>,
    success: string,
    reportError: (message: string) => void,
  ) {
    setBusy(true);
    setNotice("");
    setError("");
    setRemoveError("");
    try {
      const response = await fetch("/api/wedding/livestream", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedWeddingId: weddingId, ...changes }),
      });
      const result = (await response.json()) as {
        data?: LivestreamSettings;
        error?: { message?: string };
      };
      if (!response.ok || !result.data) {
        reportError(
          result.error?.message ?? "Couldn’t update the livestream. Try again.",
        );
        return false;
      }
      setSettings(result.data);
      if (changes.youtubeUrl !== undefined) {
        setInput(result.data.youtubeUrl ?? "");
        setEditing(!result.data.youtubeUrl);
      }
      setNotice(success);
      return true;
    } catch {
      reportError("Couldn’t update the livestream. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || busy || unchanged) return;
    if (!youtubeVideoId(input) || input.length > 2048) {
      setInvalidLink(true);
      field.current?.focus();
      return;
    }
    void update({ youtubeUrl: input }, "YouTube link saved.", setError);
  }

  async function copyGuestLink() {
    if (!settings.guestUrl) return;
    setNotice("");
    setError("");
    try {
      await navigator.clipboard.writeText(settings.guestUrl);
      setNotice("Guest link copied.");
    } catch {
      setError(
        "Couldn’t copy automatically. Select and copy the guest link instead.",
      );
    }
  }

  return (
    <div className={styles.dashboard}>
      <header className={styles.heading}>
        <h1>Live Wedding</h1>
        <p>Add a YouTube livestream and share it with family and guests.</p>
      </header>
      <div className={styles.columns}>
        <section className={styles.card} aria-labelledby="stream-config">
          <div className={styles.cardHeading}>
            <span className={styles.icon}>
              <WorkspaceIcon name="live" />
            </span>
            <h2 id="stream-config">YouTube livestream</h2>
          </div>
          <form onSubmit={save} noValidate>
            <label className={styles.label} htmlFor="youtube-link">
              Livestream URL
            </label>
            <input
              ref={field}
              id="youtube-link"
              type="url"
              inputMode="url"
              value={input}
              maxLength={2048}
              readOnly={!editing || busy}
              placeholder="https://www.youtube.com/live/…"
              aria-invalid={invalidLink}
              aria-describedby={
                invalidLink ? "youtube-help youtube-error" : "youtube-help"
              }
              onChange={(event) => {
                setInput(event.target.value);
                setInvalidLink(false);
              }}
            />
            <p id="youtube-help" className={styles.help}>
              Use a public or unlisted YouTube link with embedding enabled.
            </p>
            {invalidLink && (
              <p id="youtube-error" className={styles.error} role="alert">
                {youtubeLinkError}
              </p>
            )}
            <div className={styles.actions}>
              {editing ? (
                <Fragment key="editing-link">
                  <button
                    className="button button-primary"
                    type="submit"
                    disabled={busy || unchanged}
                  >
                    {busy ? "Saving…" : "Save link"}
                  </button>
                  {settings.youtubeUrl && (
                    <button
                      className={`button ${styles.secondary}`}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditing(false);
                        setInput(settings.youtubeUrl ?? "");
                        setInvalidLink(false);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </Fragment>
              ) : (
                <Fragment key="saved-link">
                  <button
                    className={`button ${styles.secondary}`}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setEditing(true);
                      field.current?.focus();
                      field.current?.select();
                    }}
                  >
                    Replace link
                  </button>
                  <button
                    className={`button ${styles.secondary}`}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setRemoveError("");
                      dialog.current?.showModal();
                    }}
                  >
                    Remove link
                  </button>
                </Fragment>
              )}
            </div>
          </form>
          <h3 className={styles.label}>Stream preview</h3>
          {videoId ? (
            <LivestreamPlayer videoId={videoId} preview />
          ) : (
            <div className={styles.emptyPlayer}>
              <WorkspaceIcon name="live" />
              <strong>No livestream configured</strong>
              <span>Save a YouTube link to preview the player.</span>
            </div>
          )}
        </section>

        <section className={styles.card} aria-labelledby="stream-sharing">
          <div className={styles.cardHeading}>
            <h2 id="stream-sharing">Guest viewing &amp; sharing</h2>
          </div>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              role="switch"
              checked={settings.isEnabled}
              aria-checked={settings.isEnabled}
              disabled={busy || !settings.youtubeUrl}
              onChange={(event) => {
                const isEnabled = event.currentTarget.checked;
                void update(
                  { isEnabled },
                  isEnabled
                    ? "Guest viewing enabled."
                    : "Guest viewing paused.",
                  setError,
                );
              }}
            />
            Enable guest viewing
          </label>
          <p>
            Anyone with the guest link can watch while guest viewing is enabled.
            Share the same link with family and invited guests.
          </p>
          {settings.isEnabled && settings.guestUrl && (
            <div className={styles.share}>
              <label className={styles.label} htmlFor="guest-link">
                Marry Mint Watch Live link
              </label>
              <input
                id="guest-link"
                readOnly
                value={settings.guestUrl}
                onFocus={(event) => event.currentTarget.select()}
              />
              <button
                className="button button-primary"
                type="button"
                onClick={copyGuestLink}
                disabled={busy}
              >
                Copy guest link
              </button>
              <a
                className={`button ${styles.secondary}`}
                href={settings.guestUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open guest page ↗
              </a>
              <a
                className={`button ${styles.secondary}`}
                href={`https://wa.me/?text=${encodeURIComponent(`Watch our wedding on Marry Mint: ${settings.guestUrl}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                Share via WhatsApp ↗
              </a>
            </div>
          )}
          <p className={styles.tip}>
            Pausing guest viewing hides the stream on Marry Mint. YouTube
            controls access to the direct video link.
          </p>
        </section>
      </div>
      {notice && (
        <p role="status" className={styles.message}>
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className={`${styles.message} ${styles.error}`}>
          {error}
        </p>
      )}
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="remove-stream"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <h2 id="remove-stream">Remove livestream?</h2>
        <p>
          The guest page will stop showing the video. You can add a new stream
          anytime.
        </p>
        {removeError && (
          <p className={styles.error} role="alert">
            {removeError}
          </p>
        )}
        <div className={styles.actions}>
          <button
            type="button"
            className={`button ${styles.secondary}`}
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            Keep stream
          </button>
          <button
            type="button"
            className={`button ${styles.danger}`}
            disabled={busy}
            onClick={async () => {
              if (
                await update(
                  { youtubeUrl: null },
                  "Livestream removed.",
                  setRemoveError,
                )
              ) {
                dialog.current?.close();
                field.current?.focus();
              }
            }}
          >
            {busy ? "Removing…" : "Remove livestream"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
