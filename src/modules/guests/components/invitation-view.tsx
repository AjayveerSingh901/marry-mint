"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  rsvpInput,
  unavailableInvitation,
  type PublicInvitation,
} from "../invitation-contracts";
import { InvitationDetails } from "./invitation-details";
import styles from "./invitations.module.css";

export function InvitationView({
  initialInvitation,
  token,
}: {
  initialInvitation: PublicInvitation;
  token: string;
}) {
  const [invitation, setInvitation] = useState(initialInvitation);
  const { guest } = invitation;
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(guest.rsvpStatus === "PENDING");
  const [status, setStatus] = useState(guest.rsvpStatus);
  const [count, setCount] = useState(String(guest.attendingCount || 1));
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const pending = useRef(false);
  const refreshingRequest = useRef(false);
  const endpoint = `/api/public/invitations/${token}`;

  const refresh = useCallback(async () => {
    if (refreshingRequest.current) return;
    refreshingRequest.current = true;
    setRefreshing(true);
    try {
      const response = await fetch(endpoint, {
        cache: "no-store",
        referrerPolicy: "no-referrer",
      });
      const body: { data?: PublicInvitation } = response.ok
        ? await response.json()
        : {};
      if (body.data) {
        setInvitation(body.data);
        setUnavailable(false);
      } else if (response.status === 404) setUnavailable(true);
    } catch {
      // Keep the current response and any draft if a background refresh fails.
    } finally {
      refreshingRequest.current = false;
      setRefreshing(false);
    }
  }, [endpoint]);
  useEffect(() => {
    setReady(true);
    const onFocus = () => {
      if (!pending.current) void refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  function startEditing() {
    setStatus(guest.rsvpStatus);
    setCount(String(guest.attendingCount || 1));
    setMessage("");
    setEditing(true);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || pending.current || refreshingRequest.current || unavailable)
      return;
    const result = rsvpInput.safeParse({
      status,
      attendingCount: status === "NOT_ATTENDING" ? 0 : Number(count),
    });
    if (!result.success || result.data.attendingCount > guest.maxGuests) {
      setMessage(
        `Choose a response and, if attending, enter 1 to ${guest.maxGuests} people.`,
      );
      return;
    }
    pending.current = true;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`${endpoint}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
        // Keep the Origin header for the same-origin guard without sending the link as Referer.
        referrer: "",
        referrerPolicy: "origin",
      });
      const body = await response.json().catch(() => null);
      if (response.ok) {
        setInvitation((previous) => ({
          ...previous,
          guest: {
            ...previous.guest,
            rsvpStatus: result.data.status,
            attendingCount: result.data.attendingCount,
          },
        }));
        setEditing(false);
        return;
      }
      setMessage(
        body?.error?.message ?? "Couldn’t save your response. Try again.",
      );
      if (response.status === 404) setUnavailable(true);
      if (response.status === 409 || body?.error?.code === "PARTY_SIZE_CHANGED")
        await refresh();
    } catch {
      setMessage(
        "Couldn’t confirm the save. Check your connection and try again.",
      );
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  if (unavailable)
    return (
      <section className={styles.paper} aria-live="polite">
        <h1>Invitation unavailable</h1>
        <p>{unavailableInvitation}</p>
      </section>
    );

  return (
    <div className={styles.paper}>
      <InvitationDetails invite={invitation} />
      <section className={styles.rsvp} aria-labelledby="rsvp-title">
        <h2 id="rsvp-title">Your RSVP</h2>
        <p>One reply covers all the events listed on this invitation.</p>
        {!editing && guest.rsvpStatus !== "PENDING" ? (
          <div className={styles.saved} role="status">
            <strong>Response saved</strong>
            <p>
              {guest.rsvpStatus === "ATTENDING"
                ? `Attending · ${guest.attendingCount} of ${guest.maxGuests} confirmed`
                : "Not attending"}
            </p>
            <button
              type="button"
              className="button button-text"
              onClick={startEditing}
            >
              Change response
            </button>
          </div>
        ) : (
          <form method="post" onSubmit={submit} noValidate>
            <fieldset disabled={!ready || saving} className={styles.options}>
              <legend>Will your group attend?</legend>
              <label>
                <input
                  type="radio"
                  name="status"
                  value="ATTENDING"
                  checked={status === "ATTENDING"}
                  onChange={() => setStatus("ATTENDING")}
                />{" "}
                Attending
              </label>
              <label>
                <input
                  type="radio"
                  name="status"
                  value="NOT_ATTENDING"
                  checked={status === "NOT_ATTENDING"}
                  onChange={() => setStatus("NOT_ATTENDING")}
                />{" "}
                Not attending
              </label>
            </fieldset>
            {status === "ATTENDING" && (
              <div className={styles.count}>
                <label htmlFor="rsvp-count">How many people are coming?</label>
                <input
                  id="rsvp-count"
                  aria-describedby="count-hint"
                  type="number"
                  min={1}
                  max={guest.maxGuests}
                  step={1}
                  value={count}
                  disabled={saving}
                  onChange={(event) => setCount(event.currentTarget.value)}
                />
                <p id="count-hint">
                  Include the named guest, up to {guest.maxGuests}.
                </p>
              </div>
            )}
            <div className={styles.actions}>
              <button
                type="submit"
                className="button button-primary"
                disabled={!ready || saving || refreshing}
              >
                {saving ? "Saving…" : "Save response"}
              </button>
              {editing && guest.rsvpStatus !== "PENDING" && (
                <button
                  type="button"
                  className="button button-text"
                  disabled={saving}
                  onClick={() => {
                    setMessage("");
                    setEditing(false);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
            <p role="alert" className={styles.error}>
              {message}
            </p>
          </form>
        )}
      </section>
    </div>
  );
}
