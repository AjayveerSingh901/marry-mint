"use client";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { localTaskSchema, type TaskDetails } from "../contracts";
import { formatTaskDate, taskDueInstant, taskLocalDate } from "../dates";
import styles from "./tasks.module.css";

type EventOption = { id: string; name: string; startsAt: string };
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
export function TaskForm({
  weddingId,
  timeZone,
  events,
  task,
}: {
  weddingId: string;
  timeZone: string;
  events: EventOption[];
  task?: TaskDetails;
}) {
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stale, setStale] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const pending = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => setReady(true), []);
  const due = task?.dueDate
    ? taskLocalDate(task.dueDate, timeZone).split("-")
    : [];
  function showErrors(next: Record<string, string>) {
    setErrors(next);
    const name = Object.keys(next)[0];
    const field = form.current?.elements.namedItem(
      name === "dueDate" ? "day" : name,
    );
    if (field instanceof HTMLElement) field.focus();
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || pending.current || stale) return;
    const data = new FormData(event.currentTarget);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    const day = get("day"),
      month = get("month"),
      year = get("year");
    const date =
      day || month || year
        ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
        : "";
    const parsed = localTaskSchema.safeParse({
      title: get("title"),
      description: get("description"),
      eventId: get("eventId"),
      dueDate: date,
    });
    setMessage("");
    if (!parsed.success) {
      showErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [
            String(issue.path[0]),
            issue.message,
          ]),
        ),
      );
      return;
    }
    let dueDate: string | null;
    try {
      dueDate =
        task?.dueDate && date === taskLocalDate(task.dueDate, timeZone)
          ? task.dueDate
          : taskDueInstant(date, timeZone);
    } catch {
      showErrors({ dueDate: "Choose a valid local due date." });
      return;
    }
    setErrors({});
    pending.current = true;
    setSaving(true);
    try {
      const response = await fetch(
        task ? `/api/tasks/${task.id}` : "/api/tasks",
        {
          method: task ? "PATCH" : "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: parsed.data.title,
            description: parsed.data.description,
            eventId: parsed.data.eventId || null,
            dueDate,
            ...(task
              ? { expectedVersion: task.version }
              : { expectedWeddingId: weddingId }),
          }),
        },
      );
      if (response.ok) {
        window.location.assign("/app/tasks");
        return;
      }
      const body = await response.json().catch(() => null);
      if (response.status === 409) {
        setStale(true);
        setMessage(
          "Your task or wedding changed. Reopen this form before saving; your entries are still here.",
        );
      } else if (response.status === 404) {
        setMessage(
          "This task or its selected event is unavailable. Reload the list, or choose an active event.",
        );
      } else if (response.status === 401)
        setMessage("Your session expired. Sign in again before saving.");
      else if (
        response.status === 400 &&
        body?.error?.code === "VALIDATION_ERROR"
      )
        setMessage("Please check your task details and try again.");
      else setMessage("We couldn’t save this task. Please try again.");
    } catch {
      setMessage(
        "Check your connection and the Tasks list before retrying; your save may have succeeded.",
      );
    }
    pending.current = false;
    setSaving(false);
  }
  return (
    <form ref={form} className={styles.form} onSubmit={submit} noValidate>
      <fieldset className={styles.fieldset} disabled={!ready || saving}>
        <legend className="sr-only">Task details</legend>
        <div className={styles.field}>
          <label htmlFor="task-title">Task title (required)</label>
          <input
            id="task-title"
            name="title"
            defaultValue={task?.title ?? ""}
            maxLength={200}
            required
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
            placeholder="What needs to be done?"
          />
          <p id="title-error" className={styles.error}>
            {errors.title}
          </p>
        </div>
        <div className={styles.field}>
          <label htmlFor="task-event">Linked event (optional)</label>
          <select
            id="task-event"
            name="eventId"
            defaultValue={task?.eventId ?? ""}
            aria-describedby="event-hint"
          >
            <option value="">General wedding task</option>
            {task?.eventId &&
              !events.some((event) => event.id === task.eventId) && (
                <option value={task.eventId}>
                  {task.event?.name ?? "Unavailable event"}{" "}
                  {task.event?.archivedAt
                    ? "(archived — keep or clear)"
                    : "(keep or clear)"}
                </option>
              )}
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name} ({formatTaskDate(event.startsAt, timeZone)})
              </option>
            ))}
          </select>
          <p id="event-hint" className={styles.hint}>
            Link a celebration, or keep this task for the wedding as a whole.
          </p>
        </div>
        <fieldset
          className={styles.dateFields}
          aria-describedby="due-hint dueDate-error"
        >
          <legend>Due date (optional)</legend>
          <div className={styles.dateGrid}>
            <div className={styles.field}>
              <label htmlFor="task-day">Day</label>
              <input
                id="task-day"
                name="day"
                inputMode="numeric"
                maxLength={2}
                placeholder="DD"
                defaultValue={due[2] ?? ""}
                aria-invalid={!!errors.dueDate}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="task-month">Month</label>
              <select
                id="task-month"
                name="month"
                defaultValue={due[1] ?? ""}
                aria-invalid={!!errors.dueDate}
              >
                <option value="">Month</option>
                {months.map((month, i) => (
                  <option key={month} value={String(i + 1).padStart(2, "0")}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="task-year">Year</label>
              <input
                id="task-year"
                name="year"
                inputMode="numeric"
                maxLength={4}
                placeholder="YYYY"
                defaultValue={due[0] ?? ""}
                aria-invalid={!!errors.dueDate}
              />
            </div>
          </div>
          <p id="due-hint" className={styles.hint}>
            Choose a calendar date. No time or timezone entry is needed. Leave
            all three parts blank to clear it.
          </p>
          <p id="dueDate-error" className={styles.error}>
            {errors.dueDate}
          </p>
        </fieldset>
        <div className={styles.field}>
          <label htmlFor="task-notes">Notes (optional)</label>
          <textarea
            id="task-notes"
            name="description"
            rows={5}
            maxLength={2000}
            defaultValue={task?.description ?? ""}
            placeholder="Helpful details for this preparation"
            aria-invalid={!!errors.description}
            aria-describedby={
              errors.description ? "description-error" : undefined
            }
          />
          <p id="description-error" className={styles.error}>
            {errors.description}
          </p>
        </div>
        <div className={styles.actions}>
          <a className="button button-text" href="/app/tasks">
            Cancel
          </a>
          <button
            className="button button-primary"
            type="submit"
            disabled={stale}
          >
            {saving ? "Saving…" : task ? "Save changes" : "Create task"}
          </button>
        </div>
      </fieldset>
      <p role="status" aria-live="polite" className={styles.error}>
        {message}
      </p>
      {stale && (
        <a
          className={styles.back}
          href={task ? `/app/tasks/${task.id}/edit` : "/app/tasks/new"}
        >
          Reopen current form
        </a>
      )}
    </form>
  );
}
