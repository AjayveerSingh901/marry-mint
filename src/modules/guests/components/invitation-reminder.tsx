"use client";

import { useId, useRef, useState } from "react";
import {
  type ReminderDetails,
  reminderMessage,
  whatsappReminderUrl,
} from "../reminder";
import styles from "./invitations.module.css";

export function InvitationReminder({
  guestId,
  name,
}: {
  guestId: string;
  name: string;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const [details, setDetails] = useState<ReminderDetails | null>(null);
  const [drafts, setDrafts] = useState({ en: "", hi: "" });
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">(
    "idle",
  );
  const draft = drafts[language];
  const message =
    details && draft.trim() ? reminderMessage(draft, details.url) : "";

  async function openReminder() {
    if (!dialog.current || dialog.current.open) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setDetails(null);
    setLanguage("en");
    setCopyStatus("idle");
    setError("");
    dialog.current.showModal();

    try {
      const response = await fetch(
        `/api/guests/${guestId}/invitation-link?purpose=reminder`,
        {
          cache: "no-store",
          signal: controller.signal,
        },
      );
      const body = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok || typeof body?.data?.drafts?.en !== "string") {
        setError(
          body?.error?.message ??
            "Couldn’t load the reminder. Close this dialog and try again.",
        );
        return;
      }
      const reminder: ReminderDetails = body.data;
      setDetails(reminder);
      setDrafts(reminder.drafts);
    } catch {
      if (!controller.signal.aborted)
        setError(
          "Couldn’t load the reminder. Check your connection and try again.",
        );
    }
  }

  async function copyMessage() {
    const current = request.current;
    setCopyStatus("idle");
    try {
      await navigator.clipboard.writeText(message);
      if (!current?.signal.aborted) setCopyStatus("copied");
    } catch {
      if (!current?.signal.aborted) setCopyStatus("manual");
    }
  }

  return (
    <>
      <button
        type="button"
        className="button button-text"
        onClick={openReminder}
      >
        Remind
      </button>
      <dialog
        ref={dialog}
        className={styles.reminder}
        aria-labelledby={`${id}-title`}
        onClose={() => {
          if (dialog.current?.open) return;
          request.current?.abort();
          setDetails(null);
        }}
      >
        <div className={styles.reminderBody}>
          <div className={styles.reminderHeader}>
            <h2 id={`${id}-title`}>Remind {details?.name ?? name}</h2>
            <button
              type="button"
              className={styles.reminderClose}
              aria-label="Close reminder"
              onClick={() => dialog.current?.close()}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          {!details &&
            (error ? (
              <p
                className={styles.reminderNotice}
                data-kind="warning"
                role="alert"
              >
                {error}
              </p>
            ) : (
              <p role="status">Loading reminder…</p>
            ))}
          {details && (
            <>
              <fieldset className={styles.reminderLanguages}>
                <legend className="sr-only">Message language</legend>
                <button
                  type="button"
                  aria-pressed={language === "en"}
                  onClick={() => {
                    setLanguage("en");
                    setCopyStatus("idle");
                  }}
                >
                  English
                </button>
                <button
                  type="button"
                  lang="hi"
                  aria-pressed={language === "hi"}
                  onClick={() => {
                    setLanguage("hi");
                    setCopyStatus("idle");
                  }}
                >
                  हिन्दी
                </button>
              </fieldset>
              <div className={styles.reminderField}>
                <label htmlFor={`${id}-message`}>Message</label>
                <textarea
                  id={`${id}-message`}
                  lang={language}
                  rows={4}
                  maxLength={600}
                  value={draft}
                  onChange={(event) => {
                    const value = event.target.value;
                    setDrafts((previous) => ({
                      ...previous,
                      [language]: value,
                    }));
                    setCopyStatus("idle");
                  }}
                />
              </div>
              <div className={styles.reminderLink}>
                <strong>Private invitation link</strong>
                <small>Included in both sharing actions</small>
                <span>{details.url}</span>
              </div>
              {!details.phone && (
                <p
                  className={styles.reminderNotice}
                  data-kind="warning"
                  id={`${id}-phone`}
                >
                  This group has no usable phone number. You can still copy the
                  message and send it manually.
                </p>
              )}
              <p>
                WhatsApp opens a draft for you to send there. This group stays{" "}
                <strong>Pending</strong> until they reply.
              </p>
              <p
                className={styles.reminderNotice}
                data-kind="success"
                role="status"
              >
                {copyStatus === "copied" ? "Message copied" : ""}
              </p>
              {copyStatus === "manual" && (
                <div className={styles.reminderField}>
                  <label htmlFor={`${id}-copy`}>
                    Select and copy this message manually
                  </label>
                  <textarea
                    id={`${id}-copy`}
                    rows={4}
                    readOnly
                    value={message}
                    onFocus={(event) => event.currentTarget.select()}
                  />
                </div>
              )}
            </>
          )}
          <div className={styles.reminderActions}>
            <button
              type="button"
              className="button button-text"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            {details && (
              <>
                <button
                  type="button"
                  className={`button ${styles.reminderCopy}`}
                  disabled={!message}
                  onClick={copyMessage}
                >
                  Copy message
                </button>
                {details.phone && message ? (
                  <a
                    className="button button-primary"
                    href={whatsappReminderUrl(details.phone, message)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    className="button button-primary"
                    disabled
                    aria-describedby={details.phone ? undefined : `${id}-phone`}
                  >
                    Open WhatsApp
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
