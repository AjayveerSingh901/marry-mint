"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { authErrorSchema } from "@/modules/auth/contracts";
import {
  type EventDetails,
  eventTypes,
  localEventSchema,
  toEventInput,
} from "../contracts";
import { eventLocalParts } from "../time";
import styles from "./events.module.css";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const optionalFields = [
  { name: "venueName", label: "Venue name", limit: 200 },
  { name: "address", label: "Address", limit: 1000 },
  { name: "dressCode", label: "Dress code", limit: 500 },
  { name: "description", label: "Description", limit: 5000 },
] as const;

function DateFields({
  prefix,
  label,
  value = "",
  error,
  required = false,
}: {
  prefix: string;
  label: string;
  value?: string;
  error?: string;
  required?: boolean;
}) {
  const [year = "", month = "", day = ""] = value.split("-");
  return (
    <fieldset className={styles.dateFields}>
      <legend>
        {label}
        {required && " *"}
      </legend>
      <div className={styles.dateGrid}>
        <div>
          <label htmlFor={`${prefix}Day`}>Day</label>
          <input
            id={`${prefix}Day`}
            name={`${prefix}Day`}
            defaultValue={day}
            inputMode="numeric"
            maxLength={2}
            placeholder="DD"
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${prefix}-error` : undefined}
          />
        </div>
        <div>
          <label htmlFor={`${prefix}Month`}>Month</label>
          <select
            id={`${prefix}Month`}
            name={`${prefix}Month`}
            defaultValue={month}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${prefix}-error` : undefined}
          >
            <option value="">Month</option>
            {months.map((monthName, index) => (
              <option
                key={monthName}
                value={String(index + 1).padStart(2, "0")}
              >
                {monthName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${prefix}Year`}>Year</label>
          <input
            id={`${prefix}Year`}
            name={`${prefix}Year`}
            defaultValue={year}
            inputMode="numeric"
            maxLength={4}
            placeholder="YYYY"
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${prefix}-error` : undefined}
          />
        </div>
      </div>
      {error && (
        <p id={`${prefix}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

function readDate(data: FormData, prefix: string) {
  const year = String(data.get(`${prefix}Year`) ?? "");
  const month = String(data.get(`${prefix}Month`) ?? "");
  const day = String(data.get(`${prefix}Day`) ?? "");
  return !year && !month && !day
    ? ""
    : `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

export function EventForm({
  weddingId,
  defaultDate,
  initialValues,
}: {
  weddingId: string;
  defaultDate: string;
  initialValues?: EventDetails;
}) {
  const editing = Boolean(initialValues);
  const start = initialValues
    ? eventLocalParts(initialValues.startsAt)
    : { date: defaultDate, time: "" };
  const end = initialValues?.endsAt
    ? eventLocalParts(initialValues.endsAt)
    : { date: "", time: "" };
  const form = useRef<HTMLFormElement>(null);
  const pending = useRef(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(initialValues?.name ?? "");
  const [type, setType] = useState<EventDetails["type"]>(
    initialValues?.type ?? null,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (saving) return;
    const first = Object.keys(errors)[0];
    const field =
      first === "startDate"
        ? "startDay"
        : first === "endDate"
          ? "endDay"
          : first;
    (form.current?.elements.namedItem(field) as HTMLElement | null)?.focus();
  }, [errors, saving]);

  function clearFields(names: string[]) {
    for (const field of names) {
      const control = form.current?.elements.namedItem(field) as
        HTMLInputElement | HTMLSelectElement | null;
      if (control) control.value = "";
    }
  }
  function clearEnd() {
    clearFields(["endDay", "endMonth", "endYear", "endTime"]);
    setErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([field]) => field !== "endDate" && field !== "endTime",
        ),
      ),
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || conflict) return;
    const data = new FormData(event.currentTarget);
    const result = localEventSchema.safeParse({
      name,
      type,
      startDate: readDate(data, "start"),
      startTime: data.get("startTime"),
      endDate: readDate(data, "end"),
      endTime: data.get("endTime"),
      ...Object.fromEntries(
        optionalFields.map((field) => [field.name, data.get(field.name)]),
      ),
    });
    setMessage("");
    if (!result.success) {
      setErrors(
        Object.fromEntries(
          result.error.issues.map((issue) => [
            String(issue.path[0]),
            issue.message,
          ]),
        ),
      );
      return;
    }
    setErrors({});
    pending.current = true;
    setSaving(true);
    let navigating = false;
    try {
      const input = toEventInput(result.data);
      const response = await fetch(
        initialValues ? `/api/events/${initialValues.id}` : "/api/events",
        {
          method: editing ? "PATCH" : "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            initialValues
              ? { ...input, expectedVersion: initialValues.version }
              : { ...input, expectedWeddingId: weddingId },
          ),
        },
      );
      if (response.ok) {
        navigating = true;
        window.location.replace("/app/events");
        return;
      }
      const payload = authErrorSchema.safeParse(
        await response.json().catch(() => null),
      );
      const code = payload.success ? payload.data.error.code : "INTERNAL_ERROR";
      if (
        code === "CONFLICT" ||
        code === "WEDDING_CHANGED" ||
        response.status === 404
      ) {
        setConflict(true);
        setMessage(
          "This event or wedding has changed. Your entries are still here. Reopen the saved page before trying again.",
        );
      } else if (response.status === 401) {
        setMessage("Your session expired. Sign in again before saving.");
      } else if (code === "VALIDATION_ERROR" && payload.success) {
        const details = payload.data.error.details ?? {};
        setErrors(
          Object.fromEntries(
            Object.entries(details).map(([field, message]) => [
              field === "startsAt"
                ? "startTime"
                : field === "endsAt"
                  ? "endTime"
                  : field,
              message,
            ]),
          ),
        );
        setMessage("Please check the highlighted fields.");
      } else
        setMessage(
          "We couldn’t save this event. Your entries are still here. Please try again.",
        );
    } catch {
      setMessage(
        "We couldn’t confirm the save. Check your Events list before retrying.",
      );
    } finally {
      if (!navigating) {
        pending.current = false;
        setSaving(false);
      }
    }
  }

  return (
    <form
      ref={form}
      onSubmit={submit}
      method="post"
      noValidate
      className={styles.form}
      aria-busy={saving}
    >
      <fieldset disabled={!ready || saving} className={styles.formFields}>
        <legend className="sr-only">Event details</legend>
        <fieldset className={styles.presets}>
          <legend>Ceremony preset (optional)</legend>
          <button
            type="button"
            aria-pressed={!type}
            onClick={() => setType(null)}
          >
            No preset
          </button>
          {eventTypes.map((preset) => {
            const label = preset.charAt(0) + preset.slice(1).toLowerCase();
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={type === preset}
                onClick={() => {
                  const oldLabel = type
                    ? type.charAt(0) + type.slice(1).toLowerCase()
                    : "";
                  if ((!name || name === oldLabel) && preset !== "CUSTOM")
                    setName(label);
                  setType(preset);
                }}
              >
                {label}
              </button>
            );
          })}
        </fieldset>
        <section
          className={styles.formSection}
          aria-labelledby="essential-title"
        >
          <h2 id="essential-title">Event details</h2>
          <div className={styles.field}>
            <label htmlFor="name">Event name *</label>
            <input
              id="name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={200}
              required
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "name-error" : undefined}
            />
            {errors.name && (
              <p id="name-error" className={styles.error}>
                {errors.name}
              </p>
            )}
          </div>
          <div className={styles.scheduleGrid}>
            <DateFields
              prefix="start"
              label="Date"
              required
              value={start.date}
              error={errors.startDate}
            />
            <div className={styles.field}>
              <label htmlFor="startTime">Start time *</label>
              <input
                id="startTime"
                name="startTime"
                type="time"
                step={60}
                defaultValue={start.time}
                required
                aria-invalid={Boolean(errors.startTime)}
                aria-describedby={
                  errors.startTime ? "startTime-error" : undefined
                }
              />
              {errors.startTime && (
                <p id="startTime-error" className={styles.error}>
                  {errors.startTime}
                </p>
              )}
            </div>
          </div>
          <p className={styles.timeHint}>
            All times are in Indian Standard Time.
          </p>
        </section>
        <section
          className={styles.formSection}
          aria-labelledby="optional-title"
        >
          <div className={styles.sectionHeading}>
            <h2 id="optional-title">Optional details</h2>
            <button
              type="button"
              className={styles.textButton}
              onClick={() => {
                clearEnd();
                clearFields(optionalFields.map((field) => field.name));
                setType(null);
                setErrors((current) =>
                  Object.fromEntries(
                    Object.entries(current).filter(([field]) =>
                      ["name", "startDate", "startTime"].includes(field),
                    ),
                  ),
                );
              }}
            >
              Clear optional details
            </button>
          </div>
          <div className={styles.scheduleGrid}>
            <DateFields
              prefix="end"
              label="End date"
              value={end.date}
              error={errors.endDate}
            />
            <div className={styles.field}>
              <label htmlFor="endTime">End time</label>
              <input
                id="endTime"
                name="endTime"
                type="time"
                step={60}
                defaultValue={end.time}
                aria-invalid={Boolean(errors.endTime)}
                aria-describedby={errors.endTime ? "endTime-error" : undefined}
              />
              {errors.endTime && (
                <p id="endTime-error" className={styles.error}>
                  {errors.endTime}
                </p>
              )}
            </div>
          </div>
          <div className={styles.endHint}>
            <p>
              Leave the end date blank to use the start date. Choose a later
              date for an overnight event.
            </p>
            <button
              type="button"
              className={styles.textButton}
              onClick={clearEnd}
            >
              Clear end
            </button>
          </div>
          {optionalFields.map((field) => (
            <div key={field.name} className={styles.field}>
              <label htmlFor={field.name}>{field.label}</label>
              {field.name === "description" || field.name === "address" ? (
                <textarea
                  id={field.name}
                  name={field.name}
                  defaultValue={initialValues?.[field.name] ?? ""}
                  rows={field.name === "description" ? 4 : 2}
                  maxLength={field.limit}
                  aria-invalid={Boolean(errors[field.name])}
                  aria-describedby={
                    errors[field.name] ? `${field.name}-error` : undefined
                  }
                />
              ) : (
                <input
                  id={field.name}
                  name={field.name}
                  defaultValue={initialValues?.[field.name] ?? ""}
                  maxLength={field.limit}
                  aria-invalid={Boolean(errors[field.name])}
                  aria-describedby={
                    errors[field.name] ? `${field.name}-error` : undefined
                  }
                />
              )}
              {errors[field.name] && (
                <p id={`${field.name}-error`} className={styles.error}>
                  {errors[field.name]}
                </p>
              )}
            </div>
          ))}
        </section>
        <div className={styles.actions}>
          <a className="button button-text" href="/app/events">
            Cancel
          </a>
          <button
            type="submit"
            className="button button-primary"
            disabled={!ready || saving || conflict}
          >
            {saving ? "Saving…" : editing ? "Save changes" : "Create event"}
          </button>
        </div>
      </fieldset>
      <p role="status" aria-live="polite" className={styles.error}>
        {message}
      </p>
      {conflict && (
        <a
          className="button button-text"
          href={
            initialValues
              ? `/app/events/${initialValues.id}/edit`
              : "/app/events/new"
          }
        >
          Reopen saved page
        </a>
      )}
      {message.includes("Sign in again") && (
        <a className="button button-text" href="/login">
          Sign in
        </a>
      )}
      <noscript>Enable JavaScript to save event details.</noscript>
    </form>
  );
}
