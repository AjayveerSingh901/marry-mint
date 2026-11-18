"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { authErrorSchema } from "@/modules/auth/contracts";
import { type WeddingInput, weddingSchema } from "../contracts";
import styles from "./wedding.module.css";

const fields = [
  {
    name: "brideName",
    label: "Bride’s name",
    placeholder: "e.g., Ananya Sharma",
    maxLength: 120,
  },
  {
    name: "groomName",
    label: "Groom’s name",
    placeholder: "e.g., Rohan Verma",
    maxLength: 120,
  },
  {
    name: "location",
    label: "Wedding city or location",
    placeholder: "e.g., Udaipur, Rajasthan, India",
    maxLength: 500,
  },
] as const;

export function WeddingForm({
  initialValues,
}: {
  initialValues?: WeddingInput & { id: string };
}) {
  const editing = Boolean(initialValues);
  const [year = "", month = "", day = ""] =
    initialValues?.weddingDate.split("-") ?? [];
  const formRef = useRef<HTMLFormElement>(null);
  const pending = useRef(false);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (submitting) return;
    const name = Object.keys(errors)[0];
    if (!name) return;
    const input = formRef.current?.elements.namedItem(
      name === "weddingDate" ? "weddingDay" : name,
    ) as HTMLElement | null;
    const details = input?.closest("details");
    if (details) details.open = true;
    input?.focus();
  }, [errors, submitting]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const data = new FormData(event.currentTarget);
    const result = weddingSchema.safeParse({
      brideName: data.get("brideName"),
      groomName: data.get("groomName"),
      weddingDate: `${data.get("weddingYear")}-${String(data.get("weddingMonth")).padStart(2, "0")}-${String(data.get("weddingDay")).padStart(2, "0")}`,
      weddingTime: data.get("weddingTime"),
      timeZone: initialValues?.timeZone ?? "Asia/Kolkata",
      location: { formattedAddress: data.get("location") },
      title: data.get("title"),
      description: data.get("description"),
    });
    setMessage("");
    if (!result.success) {
      setErrors(
        Object.fromEntries(
          result.error.issues.map((issue) => [
            String(issue.path[0] ?? "form"),
            issue.message,
          ]),
        ),
      );
      return;
    }
    setErrors({});
    pending.current = true;
    setSubmitting(true);
    let navigating = false;
    try {
      const response = await fetch("/api/wedding", {
        method: editing ? "PATCH" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          initialValues
            ? { ...result.data, expectedWeddingId: initialValues.id }
            : result.data,
        ),
      });
      const payload = authErrorSchema.safeParse(
        await response.json().catch(() => null),
      );
      if (
        response.ok ||
        (!editing &&
          payload.success &&
          payload.data.error.code === "ALREADY_HAS_WEDDING")
      ) {
        navigating = true;
        window.location.replace("/app");
        return;
      }
      if (response.status === 401) {
        setMessage(
          "Your session has expired. Sign in again to save your wedding details.",
        );
      } else if (
        payload.success &&
        payload.data.error.code === "WEDDING_CHANGED"
      ) {
        setMessage(
          "Your wedding has changed. Return to your wedding and reopen Edit wedding before saving.",
        );
      } else if (
        payload.success &&
        payload.data.error.code === "VALIDATION_ERROR"
      ) {
        setErrors(payload.data.error.details ?? {});
        setMessage("Please check the highlighted fields.");
      } else {
        setMessage(
          "We couldn’t save your wedding details. Your entries are still here. Please try again.",
        );
      }
    } catch {
      setMessage(
        "We couldn’t reach the server. Your details are still here. Check your connection and try again.",
      );
    } finally {
      if (!navigating) {
        pending.current = false;
        setSubmitting(false);
      }
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      method="post"
      noValidate
      aria-busy={submitting}
      className={styles.card}
    >
      <fieldset disabled={!ready || submitting} className={styles.fields}>
        <legend className="sr-only">Your wedding details</legend>
        <p className={styles.hint}>Fields marked * are required.</p>
        <div className={styles.grid}>
          {fields.map((field) => (
            <div className={styles.field} key={field.name}>
              <label htmlFor={field.name}>
                {field.label} <span aria-hidden="true">*</span>
              </label>
              <input
                name={field.name}
                placeholder={
                  "placeholder" in field ? field.placeholder : undefined
                }
                maxLength={"maxLength" in field ? field.maxLength : undefined}
                id={field.name}
                type="text"
                defaultValue={
                  field.name === "location"
                    ? initialValues?.location.formattedAddress
                    : initialValues?.[field.name]
                }
                required
                aria-invalid={Boolean(errors[field.name])}
                aria-describedby={
                  errors[field.name] ? `${field.name}-error` : undefined
                }
              />
              {errors[field.name] && (
                <p className={styles.error} id={`${field.name}-error`}>
                  {errors[field.name]}
                </p>
              )}
            </div>
          ))}
        </div>
        <fieldset className={styles.dateField}>
          <legend>
            Wedding date <span aria-hidden="true">*</span>
          </legend>
          <div className={styles.dateInputs}>
            <div className={styles.field}>
              <label htmlFor="weddingDay">Day</label>
              <input
                id="weddingDay"
                name="weddingDay"
                inputMode="numeric"
                maxLength={2}
                defaultValue={day}
                placeholder="DD"
                required
                aria-invalid={Boolean(errors.weddingDate)}
                aria-describedby={
                  errors.weddingDate ? "weddingDate-error" : undefined
                }
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="weddingMonth">Month</label>
              <select
                id="weddingMonth"
                name="weddingMonth"
                defaultValue={month}
                required
                aria-invalid={Boolean(errors.weddingDate)}
                aria-describedby={
                  errors.weddingDate ? "weddingDate-error" : undefined
                }
              >
                <option value="">Month</option>
                {[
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
                ].map((label, index) => (
                  <option
                    key={label}
                    value={String(index + 1).padStart(2, "0")}
                  >
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="weddingYear">Year</label>
              <input
                id="weddingYear"
                name="weddingYear"
                inputMode="numeric"
                maxLength={4}
                defaultValue={year}
                placeholder="YYYY"
                required
                aria-invalid={Boolean(errors.weddingDate)}
                aria-describedby={
                  errors.weddingDate ? "weddingDate-error" : undefined
                }
              />
            </div>
          </div>
          {errors.weddingDate && (
            <p className={styles.error} id="weddingDate-error">
              {errors.weddingDate}
            </p>
          )}
        </fieldset>
        <div className={styles.field}>
          <label htmlFor="weddingTime">
            Wedding time <span>(optional)</span>
          </label>
          <input
            id="weddingTime"
            name="weddingTime"
            type="time"
            step={60}
            defaultValue={initialValues?.weddingTime ?? ""}
            aria-invalid={Boolean(errors.weddingTime)}
            aria-describedby={
              errors.weddingTime
                ? "weddingTime-hint weddingTime-error"
                : "weddingTime-hint"
            }
          />
          <p id="weddingTime-hint" className={styles.hint}>
            Enter the local time at your wedding location.
          </p>
          {errors.weddingTime && (
            <p className={styles.error} id="weddingTime-error">
              {errors.weddingTime}
            </p>
          )}
        </div>
        <details className={styles.optional}>
          <summary>Optional details</summary>
          <div className={styles.field}>
            <label htmlFor="title">
              Wedding title <span>(optional)</span>
            </label>
            <input
              id="title"
              name="title"
              defaultValue={initialValues?.title ?? ""}
              placeholder="e.g., Ananya & Rohan"
              maxLength={200}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "title-error" : undefined}
            />
            {errors.title && (
              <p className={styles.error} id="title-error">
                {errors.title}
              </p>
            )}
          </div>
          <div className={styles.field}>
            <label htmlFor="description">
              Short description <span>(optional)</span>
            </label>
            <textarea
              id="description"
              name="description"
              defaultValue={initialValues?.description ?? ""}
              rows={3}
              maxLength={2000}
              placeholder="A few words about your celebration…"
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "description-error" : undefined
              }
            />
            {errors.description && (
              <p className={styles.error} id="description-error">
                {errors.description}
              </p>
            )}
          </div>
        </details>
        {!editing && (
          <p className={styles.notice}>
            You’ll become this wedding’s first admin.
          </p>
        )}
        <div className={styles.actions}>
          <a href={editing ? "/app" : "/"} className="button button-text">
            {editing ? "Cancel" : "← Back"}
          </a>
          <button
            type="submit"
            className="button button-primary"
            disabled={!ready || submitting}
          >
            {submitting
              ? editing
                ? "Saving changes…"
                : "Creating wedding…"
              : editing
                ? "Save changes"
                : "Create wedding"}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </fieldset>
      <p role="status" aria-live="polite" className={styles.message}>
        {message}
      </p>
      {message.includes("Sign in again") && (
        <a href="/login" className="button button-text">
          Sign in
        </a>
      )}
      <noscript>Enable JavaScript to save your wedding details.</noscript>
    </form>
  );
}
