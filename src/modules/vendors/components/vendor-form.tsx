"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import type { EventDetails } from "@/modules/events/contracts";
import {
  formatINR,
  parseRupees,
  rupeesInputValue,
} from "@/modules/expenses/money";
import type { ExpenseDetails } from "@/modules/expenses/contracts";
import {
  vendorCategories,
  vendorCategoryLabels,
  vendorFieldsSchema,
  type VendorDetails,
} from "../contracts";
import { ArchiveVendorButton } from "./archive-vendor-button";
import styles from "./vendors.module.css";

export function VendorForm({
  vendor,
  weddingId,
  events,
  paidPaise,
  recentExpenses,
}: {
  vendor?: VendorDetails;
  weddingId: string;
  events: EventDetails[];
  paidPaise: number;
  recentExpenses: ExpenseDetails[];
}) {
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [issues, setIssues] = useState<Record<string, string>>({});
  const sending = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const agreed = vendor?.totalAgreedCostPaise ?? null;
  const selected = new Set(vendor?.eventIds);
  const choices = events.filter(
    (event) => !event.archivedAt || selected.has(event.id),
  );
  const unavailable = [...selected].filter(
    (id) => !choices.some((event) => event.id === id),
  );

  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (pending) return;
    const first = Object.keys(issues)[0];
    const field =
      first &&
      form.current?.querySelector<HTMLElement>(`[name="${CSS.escape(first)}"]`);
    if (field) field.focus();
  }, [issues, pending]);

  function errorProps(name: string) {
    return {
      "aria-invalid": Boolean(issues[name]),
      "aria-describedby": issues[name] ? `vendor-error-${name}` : undefined,
    };
  }

  function fieldError(name: string) {
    return (
      issues[name] && (
        <span id={`vendor-error-${name}`} className={styles.error} role="alert">
          {issues[name]}
        </span>
      )
    );
  }

  function field(
    name: "name" | "contactPerson" | "phone" | "email" | "address" | "website",
    label: string,
    maxLength: number,
    type = "text",
  ) {
    return (
      <label>
        {label}
        <input
          name={name}
          type={type}
          maxLength={maxLength}
          required={name === "name"}
          defaultValue={vendor?.[name]}
          {...errorProps(name)}
        />
        {fieldError(name)}
      </label>
    );
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    setMessage("");
    const values = new FormData(event.currentTarget);
    const price = String(values.get("totalAgreedCostPaise")).trim();
    const parsed = price ? parseRupees(price, { allowZero: true }) : null;
    const eventIds = values.getAll("eventIds");
    values.delete("totalAgreedCostPaise");
    values.delete("eventIds");
    const result = vendorFieldsSchema.safeParse({
      ...Object.fromEntries(values),
      totalAgreedCostPaise: parsed ?? null,
      eventIds,
    });
    const fieldIssues: Record<string, string> = result.success
      ? {}
      : Object.fromEntries(
          result.error.issues.map((issue) => [
            String(issue.path[0]),
            issue.message,
          ]),
        );
    if (parsed === undefined)
      fieldIssues.totalAgreedCostPaise =
        "Enter a price of zero or more with up to two decimal places.";
    setIssues(fieldIssues);
    if (!result.success || parsed === undefined) return;
    sending.current = true;
    setPending(true);
    let saved = false;
    try {
      const response = await fetch(
        vendor ? `/api/vendors/${vendor.id}` : "/api/vendors",
        {
          method: vendor ? "PATCH" : "POST",
          redirect: "error",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...result.data,
            ...(vendor
              ? { expectedVersion: vendor.version }
              : { expectedWeddingId: weddingId }),
          }),
        },
      );
      const body = await response.json().catch(() => null);
      if (response.ok && typeof body?.data?.id === "string") {
        saved = true;
        window.location.replace("/app/vendors");
        return;
      }
      if (body?.error?.details && typeof body.error.details === "object")
        setIssues(
          Object.fromEntries(
            Object.entries(body.error.details).filter(
              (entry): entry is [string, string] =>
                typeof entry[1] === "string",
            ),
          ),
        );
      setMessage(
        typeof body?.error?.message === "string"
          ? body.error.message
          : "Couldn’t save the vendor. Try again.",
      );
    } catch {
      setMessage(
        "Couldn’t confirm the save. Check the vendor list before trying again.",
      );
    } finally {
      if (!saved) {
        sending.current = false;
        setPending(false);
      }
    }
  }

  return (
    <div className={styles.page}>
      <a className={styles.link} href="/app/vendors">
        ← Back to vendors
      </a>
      <header className={styles.header}>
        <div>
          <h1>{vendor ? "Edit vendor" : "Add vendor"}</h1>
          <p>
            Record vendor details, wedding events, and an optional agreed price.
          </p>
        </div>
      </header>
      <div className={styles.editor}>
        <form
          method="post"
          noValidate
          ref={form}
          onSubmit={save}
          aria-busy={pending}
        >
          <fieldset className={styles.formFields} disabled={!ready || pending}>
            <section className={styles.panel} aria-labelledby="vendor-basic">
              <h2 id="vendor-basic">Basic details</h2>
              {field("name", "Vendor name", 200)}
              <div className={styles.pair}>
                <label>
                  Category
                  <select
                    name="category"
                    required
                    defaultValue={vendor?.category ?? ""}
                    {...errorProps("category")}
                  >
                    <option value="" disabled>
                      Choose a category
                    </option>
                    {vendorCategories.map((category) => (
                      <option key={category} value={category}>
                        {vendorCategoryLabels[category]}
                      </option>
                    ))}
                  </select>
                  {fieldError("category")}
                </label>
                {field("contactPerson", "Contact person (optional)", 200)}
              </div>
            </section>
            <section className={styles.panel} aria-labelledby="vendor-contact">
              <h2 id="vendor-contact">Contact information</h2>
              <div className={styles.pair}>
                {field("phone", "Phone (optional)", 50, "tel")}
                {field("email", "Email (optional)", 254, "email")}
              </div>
              {field("website", "Website (optional)", 500, "url")}
              {field("address", "Address (optional)", 500)}
            </section>
            <section className={styles.panel} aria-labelledby="vendor-price">
              <h2 id="vendor-price">Agreed price</h2>
              <label>
                Agreed price in rupees (optional)
                <input
                  name="totalAgreedCostPaise"
                  inputMode="decimal"
                  defaultValue={agreed === null ? "" : rupeesInputValue(agreed)}
                  placeholder="e.g. 50000.00"
                  {...errorProps("totalAgreedCostPaise")}
                />
                {fieldError("totalAgreedCostPaise")}
              </label>
              <p>
                Leave this blank if you haven’t agreed on a price. Record
                payments separately in Expenses.
              </p>
            </section>
            <section className={styles.panel} aria-labelledby="vendor-events">
              <h2 id="vendor-events">Linked wedding events</h2>
              {choices.length + unavailable.length > 0 ? (
                <div className={styles.pair}>
                  {choices.map(({ id, name, archivedAt, venueName }) => (
                    <label key={id} className={styles.checkbox}>
                      <input
                        type="checkbox"
                        name="eventIds"
                        value={id}
                        defaultChecked={selected.has(id)}
                        {...errorProps("eventIds")}
                      />
                      <span>
                        {name}
                        {archivedAt ? " (archived)" : ""}
                        {venueName && <small>{venueName}</small>}
                      </span>
                    </label>
                  ))}
                  {unavailable.map((id) => (
                    <label className={styles.checkbox} key={id}>
                      <input
                        type="checkbox"
                        name="eventIds"
                        value={id}
                        defaultChecked
                      />
                      Event unavailable
                    </label>
                  ))}
                </div>
              ) : (
                <p>Add events in the wedding workspace to link them here.</p>
              )}
              {fieldError("eventIds")}
            </section>
            <section className={styles.panel} aria-labelledby="vendor-notes">
              <h2 id="vendor-notes">Planner notes</h2>
              <label>
                Notes (optional)
                <textarea
                  name="notes"
                  rows={4}
                  maxLength={2000}
                  defaultValue={vendor?.notes}
                  {...errorProps("notes")}
                />
                {fieldError("notes")}
              </label>
            </section>
            <div className={styles.actions}>
              <a className={styles.secondary} href="/app/vendors">
                Cancel
              </a>
              <button className="button button-primary" type="submit">
                {pending ? "Saving…" : vendor ? "Save changes" : "Save vendor"}
              </button>
            </div>
          </fieldset>
          <p className={styles.error} role="status">
            {message}
          </p>
        </form>
        {vendor && (
          <aside className={styles.panel} aria-labelledby="vendor-ledger">
            <h2 id="vendor-ledger">Agreed price and payments</h2>
            <dl className={styles.pricing}>
              <div>
                <dt>Agreed price</dt>
                <dd>{agreed === null ? "Not specified" : formatINR(agreed)}</dd>
              </div>
              <div>
                <dt>Paid to date</dt>
                <dd>{formatINR(paidPaise)}</dd>
              </div>
              {agreed !== null && (
                <div>
                  <dt>
                    {paidPaise > agreed
                      ? "Paid above agreed price"
                      : "Remaining agreed price"}
                  </dt>
                  <dd>{formatINR(Math.abs(agreed - paidPaise))}</dd>
                </div>
              )}
            </dl>
            {recentExpenses.length > 0 && (
              <ul
                className={styles.payments}
                aria-label="Recent linked expenses"
              >
                {recentExpenses.map((expense) => (
                  <li key={expense.id}>
                    <a
                      className={styles.link}
                      href={`/app/expenses/${expense.id}/edit`}
                    >
                      {expense.title}
                    </a>
                    <strong>{formatINR(expense.amountPaise)}</strong>
                  </li>
                ))}
              </ul>
            )}
            <a
              className={styles.link}
              href={`/app/expenses?vendorId=${vendor.id}`}
            >
              View linked expenses
            </a>
          </aside>
        )}
      </div>
      {vendor && (
        <section
          className={styles.archiveZone}
          aria-labelledby="vendor-archive"
        >
          <div>
            <h2 id="vendor-archive">Archive this vendor</h2>
            <p>Existing linked expenses will keep this vendor.</p>
          </div>
          <ArchiveVendorButton vendor={vendor} returnToList />
        </section>
      )}
    </div>
  );
}
