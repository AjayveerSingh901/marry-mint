"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { ComingSoonButton } from "@/components/coming-soon-button";
import { signinSchema, authErrorSchema } from "../contracts";
import { authSuccessPath, useInviteAuthLink } from "./invite-continuation";
import styles from "./signup.module.css";

type FieldErrors = { email?: string; password?: string };

export function SigninForm() {
  const signupHref = useInviteAuthLink("/signup");
  const submissionPending = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [clientReady, setClientReady] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    setClientReady(true);
  }, []);

  useEffect(() => {
    if (submitting) return;
    const field = (["email", "password"] as const).find((name) => errors[name]);
    const input = field
      ? (formRef.current?.elements.namedItem(field) as HTMLInputElement | null)
      : null;
    input?.focus();
  }, [errors, submitting]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionPending.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const result = signinSchema.safeParse({
      email: values.get("email"),
      password: values.get("password"),
    });
    setMessage("");
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      setErrors({
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      });
      return;
    }
    setErrors({});
    submissionPending.current = true;
    setSubmitting(true);
    setMessage("Signing you in…");
    let navigating = false;
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      if (!response.ok) {
        const payload = authErrorSchema.safeParse(
          await response.json().catch(() => null),
        );
        const code = payload.success
          ? payload.data.error.code
          : "INTERNAL_ERROR";
        if (code === "INVALID_CREDENTIALS")
          setMessage("Invalid email or password.");
        else if (code === "RATE_LIMITED")
          setMessage("Too many sign-in attempts. Please try again later.");
        else setMessage("We couldn’t sign you in. Please try again.");
        return;
      }
      form.reset();
      setPasswordVisible(false);
      navigating = true;
      window.location.replace(authSuccessPath());
    } catch {
      setMessage(
        "We couldn’t reach the server. Check your connection and try again.",
      );
    } finally {
      if (!navigating) {
        submissionPending.current = false;
        setSubmitting(false);
      }
    }
  }

  return (
    <section className={styles.formCard} aria-labelledby="login-title">
      <div className={styles.introduction}>
        <p className={styles.edition}>
          <span aria-hidden="true" />
          Marry Mint • Wedding planning, together
        </p>
        <h1 id="login-title">Welcome back</h1>
        <p>Sign in to continue planning your celebrations together.</p>
      </div>
      <form
        ref={formRef}
        method="post"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={submitting}
      >
        <fieldset
          className={styles.formFields}
          disabled={!clientReady || submitting}
        >
          <div className={styles.field}>
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="priya@example.com"
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
            />
            {errors.email && (
              <p
                className={styles.fieldError}
                id="login-email-error"
                role="alert"
              >
                {errors.email}
              </p>
            )}
          </div>
          <div className={styles.field}>
            <label htmlFor="login-password">Password</label>
            <div className={styles.inputWrap}>
              <input
                id="login-password"
                name="password"
                type={passwordVisible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "login-password-error" : undefined
                }
              />
              <button
                type="button"
                className={styles.passwordToggle}
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                aria-pressed={passwordVisible}
                aria-controls="login-password"
                onClick={() => setPasswordVisible(!passwordVisible)}
              >
                <span
                  className={styles.eye}
                  data-visible={passwordVisible}
                  aria-hidden="true"
                />
              </button>
            </div>
            {errors.password && (
              <p
                className={styles.fieldError}
                id="login-password-error"
                role="alert"
              >
                {errors.password}
              </p>
            )}
          </div>
          <div className={styles.forgotPassword}>
            <ComingSoonButton
              className={styles.signinButton}
              feature="Password reset"
            >
              Forgot password?
            </ComingSoonButton>
          </div>
          <button
            type="submit"
            className={styles.submitButton}
            disabled={!clientReady || submitting}
          >
            {submitting ? "Signing in…" : "Sign in"}{" "}
            <span aria-hidden="true">→</span>
          </button>
          <div className={styles.signinPrompt}>
            New to Marry Mint?{" "}
            <Link href={signupHref} className={styles.signinButton}>
              Create an account
            </Link>
          </div>
        </fieldset>
      </form>
      <p className={styles.formMessage} role="status" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
