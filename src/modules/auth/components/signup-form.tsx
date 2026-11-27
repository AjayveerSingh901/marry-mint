"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { legalLinks } from "@/components/legal-links";
import { signupSchema, authErrorSchema } from "../contracts";
import { authSuccessPath, useInviteAuthLink } from "./invite-continuation";
import styles from "./signup.module.css";

type FieldErrors = { name?: string; email?: string; password?: string };

export function SignupForm() {
  const loginHref = useInviteAuthLink("/login");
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
    const field = (["name", "email", "password"] as const).find(
      (name) => errors[name],
    );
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
    const result = signupSchema.safeParse({
      name: values.get("name"),
      email: values.get("email"),
      password: values.get("password"),
    });
    setMessage("");
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      setErrors({
        name: fieldErrors.name?.[0],
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      });
      return;
    }
    setErrors({});
    submissionPending.current = true;
    setSubmitting(true);
    setMessage("Creating your account…");
    let navigating = false;
    try {
      const response = await fetch("/api/auth/signup", {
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
        if (code === "EMAIL_ALREADY_EXISTS") {
          setErrors({ email: "An account with this email already exists." });
          setMessage("");
        } else if (
          code === "VALIDATION_ERROR" &&
          payload.success &&
          payload.data.error.details
        ) {
          const details = payload.data.error.details;
          setErrors(details);
          setMessage("Please check the signup fields.");
        } else {
          setMessage(
            code === "RATE_LIMITED"
              ? "Too many signup attempts. Please try again later."
              : "We couldn’t create your account. Please try again.",
          );
        }
        return;
      }
      form.reset();
      setPasswordVisible(false);
      setMessage("Your account is ready. Opening your wedding workspace…");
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
    <section className={styles.formCard} aria-labelledby="signup-title">
      <div className={styles.introduction}>
        <p className={styles.edition}>
          <span aria-hidden="true" />
          Marry Mint • Wedding planning, together
        </p>
        <h1 id="signup-title">Create your account</h1>
        <p>
          Bring rituals, guest lists, and aesthetic visions together into quiet,
          unified harmony.
        </p>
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
            <label htmlFor="signup-name">Full name</label>
            <div className={styles.inputWrap}>
              <input
                id="signup-name"
                name="name"
                autoComplete="name"
                placeholder="Priya Sharma"
                required
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "signup-name-error" : undefined}
              />
              <span className={styles.nameSeal} aria-hidden="true">
                ✧
              </span>
            </div>
            {errors.name && (
              <p
                className={styles.fieldError}
                id="signup-name-error"
                role="alert"
              >
                {errors.name}
              </p>
            )}
          </div>
          <div className={styles.field}>
            <label htmlFor="signup-email">Email address</label>
            <input
              id="signup-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="priya@example.com"
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "signup-email-error" : undefined}
            />
            {errors.email && (
              <p
                className={styles.fieldError}
                id="signup-email-error"
                role="alert"
              >
                {errors.email}
              </p>
            )}
          </div>
          <div className={styles.field}>
            <label htmlFor="signup-password">Password</label>
            <div className={styles.inputWrap}>
              <input
                id="signup-password"
                name="password"
                type={passwordVisible ? "text" : "password"}
                autoComplete="new-password"
                minLength={15}
                placeholder="Create a password"
                required
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password
                    ? "signup-password-hint signup-password-error"
                    : "signup-password-hint"
                }
              />
              <button
                type="button"
                className={styles.passwordToggle}
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                aria-pressed={passwordVisible}
                aria-controls="signup-password"
                onClick={() => setPasswordVisible(!passwordVisible)}
              >
                <span
                  className={styles.eye}
                  data-visible={passwordVisible}
                  aria-hidden="true"
                />
              </button>
            </div>
            <p id="signup-password-hint" className={styles.passwordHint}>
              <span className={styles.passwordShield} aria-hidden="true" />
              Use at least 15 characters. Spaces and passphrases are welcome.
            </p>
            {errors.password && (
              <p
                className={styles.fieldError}
                id="signup-password-error"
                role="alert"
              >
                {errors.password}
              </p>
            )}
          </div>
          <p className={styles.legalNotice}>
            Before creating an account, review the{" "}
            <Link href={legalLinks.terms.href}>{legalLinks.terms.label}</Link>
            {" and "}
            <Link href={legalLinks.privacy.href}>
              {legalLinks.privacy.label}
            </Link>
            .
          </p>
          <button
            type="submit"
            className={styles.submitButton}
            disabled={!clientReady || submitting}
          >
            {submitting ? "Creating account…" : "Create account"}{" "}
            <span aria-hidden="true">→</span>
          </button>
          <div className={styles.signinPrompt}>
            Already have an account?{" "}
            <Link href={loginHref} className={styles.signinButton}>
              Sign in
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
