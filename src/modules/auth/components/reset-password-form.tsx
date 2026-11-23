"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { newPasswordSchema, passwordResetTokenSchema } from "../contracts";
import { BackToSignin, RecoveryIntro } from "./recovery-content";
import { postRecovery } from "./recovery-request";
import styles from "./recovery.module.css";
import authStyles from "./signup.module.css";

function ResetPasswordField({
  name,
  label,
  error,
}: {
  name: "password" | "confirm-password";
  label: string;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);
  const description =
    name === "password" ? "recovery-password-hint" : undefined;
  const descriptionIds = [description, error && `${name}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={authStyles.field}>
      <label htmlFor={name}>{label}</label>
      <div className={authStyles.inputWrap}>
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          required
          aria-invalid={Boolean(error)}
          aria-describedby={descriptionIds || undefined}
        />
        <button
          type="button"
          className={authStyles.passwordToggle}
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-controls={name}
          onClick={() => setVisible(!visible)}
        >
          <span
            aria-hidden="true"
            className={authStyles.eye}
            data-visible={visible}
          />
        </button>
      </div>
      {error && (
        <p id={`${name}-error`} className={authStyles.fieldError} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function invalidLink(code: string) {
  return code === "INVALID_TOKEN" || code === "TOKEN_EXPIRED";
}

function ResetPasswordFields({ token }: { token: string }) {
  const [state, setState] = useState<
    "checking" | "retry" | "form" | "invalid" | "success"
  >("checking");
  const [checkRequest, setCheckRequest] = useState({ token });
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{
    password?: string;
    "confirm-password"?: string;
  }>({});
  const [message, setMessage] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    const request = new AbortController();
    postRecovery("reset-password/check", checkRequest, request.signal)
      .then((code) => {
        if (request.signal.aborted) return;
        if (!code) setState("form");
        else if (invalidLink(code)) setState("invalid");
        else setState("retry");
      })
      .catch(() => {
        if (!request.signal.aborted) setState("retry");
      });
    return () => request.abort();
  }, [checkRequest]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const password = newPasswordSchema.safeParse(values.get("password"));
    setMessage("");
    if (!password.success) {
      setErrors({ password: password.error.issues[0].message });
      form.querySelector<HTMLInputElement>('[name="password"]')?.focus();
      return;
    }
    if (password.data !== values.get("confirm-password")) {
      setErrors({ "confirm-password": "The passwords don’t match." });
      form
        .querySelector<HTMLInputElement>('[name="confirm-password"]')
        ?.focus();
      return;
    }
    setErrors({});
    setPending(true);
    submitting.current = true;
    try {
      const error = await postRecovery("reset-password", {
        token,
        password: password.data,
      });
      if (!error) {
        form.reset();
        if (
          new URLSearchParams(window.location.hash.slice(1)).get("token") ===
          token
        )
          window.history.replaceState(
            window.history.state,
            "",
            window.location.pathname,
          );
        setState("success");
      } else if (invalidLink(error)) setState("invalid");
      else if (error === "RATE_LIMITED")
        setMessage("Too many reset attempts. Please try again later.");
      else setMessage("We couldn’t update your password. Please try again.");
    } catch {
      setMessage(
        "We couldn’t reach the server. Check your connection and try again.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  if (state === "invalid") return <InvalidResetLink />;
  if (state === "success")
    return (
      <>
        <RecoveryIntro title="Your password has been updated" status>
          You’ve been signed out on all devices. Sign in with your new password.
        </RecoveryIntro>
        <BackToSignin primary />
      </>
    );
  if (state === "checking") return <CheckingResetLink />;
  if (state === "retry")
    return (
      <>
        <RecoveryIntro title="We couldn’t check your reset link" status>
          Try again in a moment.
        </RecoveryIntro>
        <button
          type="button"
          className={authStyles.submitButton}
          onClick={() => {
            setState("checking");
            setCheckRequest({ token });
          }}
        >
          Try again
        </button>
        <BackToSignin />
      </>
    );

  return (
    <>
      <RecoveryIntro title="Set a new password">
        Choose a new password for your Marry Mint account.
      </RecoveryIntro>
      <form onSubmit={submit} method="post" noValidate aria-busy={pending}>
        <fieldset className={authStyles.formFields} disabled={pending}>
          <ResetPasswordField
            name="password"
            label="New password"
            error={errors.password}
          />
          <ResetPasswordField
            name="confirm-password"
            label="Confirm new password"
            error={errors["confirm-password"]}
          />
          <p id="recovery-password-hint" className={styles.hint}>
            Use 15–128 characters. Spaces and passphrases are welcome.
          </p>
          <button type="submit" className={authStyles.submitButton}>
            {pending ? "Resetting…" : "Reset password"}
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

function CheckingResetLink() {
  return (
    <RecoveryIntro title="Checking your reset link" status>
      Please wait a moment.
    </RecoveryIntro>
  );
}

function InvalidResetLink() {
  return (
    <>
      <RecoveryIntro title="This reset link is no longer valid" status>
        Request a new link to set your password.
      </RecoveryIntro>
      <Link href="/forgot-password" className={authStyles.submitButton}>
        Request a new link
      </Link>
      <BackToSignin />
    </>
  );
}

export function ResetPasswordForm() {
  const [token, setToken] = useState<string | null>();
  useEffect(() => {
    function readToken() {
      const result = passwordResetTokenSchema.safeParse(
        new URLSearchParams(window.location.hash.slice(1)).get("token"),
      );
      setToken(result.success ? result.data : null);
    }
    readToken();
    window.addEventListener("hashchange", readToken);
    return () => window.removeEventListener("hashchange", readToken);
  }, []);

  if (token === undefined)
    return (
      <>
        <CheckingResetLink />
        <noscript>
          <p className={styles.hint}>
            Enable JavaScript to use your reset link.
          </p>
        </noscript>
      </>
    );
  if (!token) return <InvalidResetLink />;
  return <ResetPasswordFields key={token} token={token} />;
}
