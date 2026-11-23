"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { forgotPasswordSchema } from "../contracts";
import { BackToSignin, RecoveryIntro } from "./recovery-content";
import { postRecovery } from "./recovery-request";
import styles from "./recovery.module.css";
import authStyles from "./signup.module.css";

export function ForgotPasswordForm() {
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);

  useEffect(() => setReady(true), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const result = forgotPasswordSchema.safeParse({
      email: inputRef.current?.value,
    });
    setMessage("");
    if (!result.success) {
      setFieldError(result.error.issues[0].message);
      inputRef.current?.focus();
      return;
    }
    setFieldError("");
    submitting.current = true;
    setPending(true);
    try {
      const error = await postRecovery("forgot-password", result.data);
      if (!error) setConfirmation(true);
      else if (error === "RATE_LIMITED")
        setMessage("Too many reset requests. Please try again later.");
      else setMessage("We couldn’t process your request. Please try again.");
    } catch {
      setMessage(
        "We couldn’t reach the server. Check your connection and try again.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  if (confirmation)
    return (
      <>
        <RecoveryIntro title="Check your inbox" status>
          If an account exists for that email, we’ll send you a reset link.
        </RecoveryIntro>
        <p className={styles.hint}>
          Check your Spam folder if the email doesn’t arrive.
        </p>
        <BackToSignin primary />
        <button
          className={styles.back}
          onClick={() => setConfirmation(false)}
          type="button"
        >
          Use a different email
        </button>
      </>
    );

  return (
    <>
      <RecoveryIntro title="Forgot your password?">
        Enter the email address you use for Marry Mint.
      </RecoveryIntro>
      <form onSubmit={submit} method="post" noValidate aria-busy={pending}>
        <fieldset
          className={authStyles.formFields}
          disabled={!ready || pending}
        >
          <div className={authStyles.field}>
            <label htmlFor="recovery-email">Email address</label>
            <input
              ref={inputRef}
              id="recovery-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? "recovery-email-error" : undefined}
            />
            {fieldError && (
              <p
                id="recovery-email-error"
                className={authStyles.fieldError}
                role="alert"
              >
                {fieldError}
              </p>
            )}
          </div>
          <button type="submit" className={authStyles.submitButton}>
            {pending ? "Sending…" : "Send reset link"}{" "}
            <span aria-hidden="true">→</span>
          </button>
        </fieldset>
      </form>
      <p role="status" className={authStyles.formMessage}>
        {message}
      </p>
      <BackToSignin />
    </>
  );
}
