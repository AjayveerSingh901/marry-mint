"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { formatEventDate, formatEventTime } from "@/modules/events/time";
import { guestFields, type GuestDetails, type GuestEvent } from "../contracts";
import styles from "./guests.module.css";

export function GuestForm({
  events,
  guest,
  weddingId,
}: {
  events: GuestEvent[];
  guest?: GuestDetails;
  weddingId: string;
}) {
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stale, setStale] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const pending = useRef(false);
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => setReady(true), []);

  const selected = new Set(guest?.invitedEventIds);
  const unavailable = [...selected].filter(
    (id) => !events.some((event) => event.id === id),
  );
  const choices = [
    ...events,
    ...unavailable.map(
      (id) =>
        guest?.invitedEvents.find((event) => event.id === id) ?? {
          id,
          name: "Unavailable event",
          startsAt: "",
          archivedAt: null,
        },
    ),
  ];
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || pending.current || stale) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const fields = guestFields.safeParse({
      name: data.get("name"),
      email: data.get("email"),
      phone: data.get("phone"),
      notes: data.get("notes"),
      maxGuests: Number(data.get("maxGuests")),
      invitedEventIds: data.getAll("invitedEventIds"),
    });
    setMessage("");
    setErrors({});
    if (!fields.success) {
      const issues = Object.fromEntries(
        fields.error.issues.map((issue) => [
          String(issue.path[0]),
          issue.message,
        ]),
      );
      setErrors(issues);
      form
        .querySelector<HTMLElement>(
          `[name="${String(fields.error.issues[0].path[0])}"]`,
        )
        ?.focus();
      return;
    }
    pending.current = true;
    setSaving(true);
    try {
      const response = await fetch(
        guest ? `/api/guests/${guest.id}` : "/api/guests",
        {
          method: guest ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...fields.data,
            ...(guest
              ? { expectedVersion: guest.version }
              : { expectedWeddingId: weddingId }),
          }),
        },
      );
      if (response.ok) {
        window.location.assign("/app/guests");
        return;
      }
      const body = await response.json().catch(() => null);
      if (response.status === 409) setStale(true);
      if (response.status === 400 && body?.error?.details)
        setErrors(body.error.details);
      setMessage(
        response.status === 401
          ? "Your session expired. Sign in again before saving."
          : (body?.error?.message ?? "We couldn’t save this guest group."),
      );
      status.current?.focus();
    } catch {
      setMessage(
        "Check your connection and the guest list before trying again. Your save may have gone through.",
      );
      status.current?.focus();
    }
    pending.current = false;
    setSaving(false);
  }
  const invalid = (name: string) => ({
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const error = (name: string) => (
    <p
      className={styles.error}
      id={`${name}-error`}
      role={errors[name] ? "alert" : undefined}
    >
      {errors[name]}
    </p>
  );
  return (
    <form method="post" onSubmit={save} noValidate className={styles.form}>
      <fieldset className={styles.fields} disabled={!ready || saving}>
        <legend className="sr-only">Guest group details</legend>
        <label htmlFor="guest-name">Guest or group name (required)</label>
        <input
          name="name"
          id="guest-name"
          required
          maxLength={120}
          defaultValue={guest?.name}
          placeholder="e.g. Sharma family"
          {...invalid("name")}
        />
        {error("name")}
        <label htmlFor="guest-size">Maximum party size</label>
        <input
          name="maxGuests"
          id="guest-size"
          type="number"
          min={1}
          max={10000}
          step={1}
          required
          defaultValue={guest?.maxGuests ?? 1}
          {...invalid("maxGuests")}
          aria-describedby="party-hint maxGuests-error"
        />
        <p className={styles.hint} id="party-hint">
          Include the named guest. A party size of 4 means that person and up to
          3 others.
        </p>
        {error("maxGuests")}
        <div className={styles.pair}>
          <div>
            <label htmlFor="guest-email">Email (optional)</label>
            <input
              name="email"
              id="guest-email"
              type="email"
              maxLength={254}
              defaultValue={guest?.email}
              {...invalid("email")}
            />
            {error("email")}
          </div>
          <div>
            <label htmlFor="guest-phone">Phone (optional)</label>
            <input
              name="phone"
              id="guest-phone"
              type="tel"
              maxLength={40}
              defaultValue={guest?.phone}
              {...invalid("phone")}
            />
            {error("phone")}
          </div>
        </div>
        <fieldset
          className={styles.eventChoices}
          aria-describedby="event-hint invitedEventIds-error"
        >
          <legend>Invited events (optional)</legend>
          <p className={styles.hint} id="event-hint">
            {events.length
              ? "Select any events this group is invited to."
              : "There are no active events. You can still save this group."}
          </p>
          {choices.map((choice) => (
            <label key={choice.id} className={styles.choice}>
              <input
                type="checkbox"
                name="invitedEventIds"
                value={choice.id}
                defaultChecked={selected.has(choice.id)}
              />
              <span>
                {choice.name}
                {choice.archivedAt ? " (archived)" : ""}
                {choice.startsAt && (
                  <small>
                    {formatEventDate(choice.startsAt)} ·{" "}
                    {formatEventTime(choice.startsAt)} IST
                  </small>
                )}
              </span>
            </label>
          ))}
          {error("invitedEventIds")}
        </fieldset>
        <label htmlFor="guest-notes">Planner notes (optional)</label>
        <textarea
          name="notes"
          id="guest-notes"
          rows={4}
          maxLength={2000}
          defaultValue={guest?.notes}
          {...invalid("notes")}
        />
        {error("notes")}
        <div className={styles.actions}>
          <a className="button button-text" href="/app/guests">
            Cancel
          </a>
          <button
            type="submit"
            className="button button-primary"
            disabled={!ready || saving || stale}
          >
            {saving ? "Saving…" : guest ? "Save changes" : "Add guest"}
          </button>
        </div>
      </fieldset>
      <p ref={status} tabIndex={-1} className={styles.error} role="status">
        {message}
      </p>
      {stale && (
        <a
          className="button button-text"
          href={guest ? `/app/guests/${guest.id}/edit` : "/app/guests/new"}
        >
          Reopen form
        </a>
      )}
    </form>
  );
}
