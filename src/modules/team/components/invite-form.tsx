"use client";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { inviteInput, roleLabels, type TeamRole } from "../contracts";
import styles from "./team.module.css";
export function InviteForm({ weddingId }: { weddingId: string }) {
  const [ready, setReady] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [invalidEmail, setInvalidEmail] = useState(false);
  const [sent, setSent] = useState<{ email: string; role: TeamRole } | null>(
    null,
  );
  const pending = useRef(false);
  useEffect(() => setReady(true), []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || pending.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const input = inviteInput.safeParse({
      email: values.get("email"),
      role: values.get("role"),
      expectedWeddingId: weddingId,
    });
    setInvalidEmail(false);
    setMessage("");
    if (!input.success) {
      setInvalidEmail(true);
      setMessage("Enter a valid email address and choose a role.");
      form.querySelector("input")?.focus();
      return;
    }
    pending.current = true;
    setSending(true);
    try {
      const response = await fetch("/api/members/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      const body = await response.json().catch(() => null);
      if (response.ok)
        setSent({ email: input.data.email, role: input.data.role });
      else
        setMessage(
          body?.error?.message ?? "Couldn’t send the invitation. Try again.",
        );
    } catch {
      setMessage(
        "Couldn’t confirm sending. Check the pending list before trying again.",
      );
    } finally {
      pending.current = false;
      setSending(false);
    }
  }
  if (sent)
    return (
      <section className={styles.card} role="status">
        <h2>Invitation sent</h2>
        <p>
          {sent.email} was invited as {roleLabels[sent.role]}. Their link
          expires in 7 days.
        </p>
        <div className={styles.actions}>
          <a className="button button-primary" href="/app/wedding-team">
            View pending invitations
          </a>
          <button
            className="button button-text"
            type="button"
            onClick={() => setSent(null)}
          >
            Invite another member
          </button>
        </div>
      </section>
    );
  return (
    <form className={styles.card} method="post" onSubmit={submit} noValidate>
      <fieldset className={styles.fields} disabled={!ready || sending}>
        <legend className="sr-only">Invitation details</legend>
        <label htmlFor="invite-email">Email address</label>
        <input
          id="invite-email"
          name="email"
          type="email"
          required
          maxLength={254}
          placeholder="name@example.com"
          aria-invalid={invalidEmail}
          aria-describedby="invite-feedback"
        />
        <label htmlFor="invite-role">Role</label>
        <select
          id="invite-role"
          name="role"
          defaultValue="MANAGER"
          aria-describedby="team-role-description"
        >
          <option value="MANAGER">Manager</option>
          <option value="ADMIN">Admin</option>
        </select>
        <p id="team-role-description">
          Managers help plan the wedding. Admins can also manage team
          invitations.
        </p>
        <div className={styles.actions}>
          <a className="button button-text" href="/app/wedding-team">
            Cancel
          </a>
          <button
            type="submit"
            className="button button-primary"
            disabled={!ready || sending}
          >
            {sending ? "Sending…" : "Send invitation"}
          </button>
        </div>
      </fieldset>
      <p className={styles.error} id="invite-feedback" role="alert">
        {message}
      </p>
    </form>
  );
}
