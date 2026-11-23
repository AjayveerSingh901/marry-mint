import "server-only";
import { z } from "zod";
import { AppError } from "@/server/http/errors";

type SendResult = { ok: true } | { ok: false; message: string };
export function getResendConfig() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = z.email().safeParse(process.env.RESEND_FROM_EMAIL?.trim());
  if (!key || !from.success)
    throw new AppError(
      "EMAIL_UNAVAILABLE",
      "Email isn’t configured. Ask the workspace operator to set up Resend.",
      503,
    );
  return { key, from: from.data };
}

async function resendFailure(response: Response, from: string) {
  if (response.status === 401)
    return "Resend rejected the API key. Check that it is active and has Sending access.";
  if (response.status === 429)
    return "Resend reached a sending limit. Check your Resend limits before trying again.";
  if (response.status === 403) {
    const payload: unknown = await response.json().catch(() => null);
    if (
      from.toLowerCase().endsWith("@resend.dev") &&
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string" &&
      /only send testing emails to your own email address/i.test(
        payload.message,
      )
    )
      return "The Resend test sender can only send to your Resend account email. To invite someone else, use a sender on a verified domain.";
    return "Resend refused this send. Check your sender domain, API key permissions, and the request under Logs in Resend.";
  }
  return "Email delivery couldn’t be confirmed. Check the request under Logs in Resend before trying again.";
}

async function sendEmail(
  config: ReturnType<typeof getResendConfig>,
  email: { to: string; subject: string; text: string; idempotencyKey: string },
): Promise<SendResult> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.key}`,
        "Content-Type": "application/json",
        "Idempotency-Key": email.idempotencyKey,
      },
      body: JSON.stringify({
        from: `Marry Mint <${config.from}>`,
        to: [email.to],
        subject: email.subject,
        text: email.text,
      }),
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    if (response.ok) return { ok: true };
    return {
      ok: false,
      message: await resendFailure(response, config.from),
    };
  } catch {
    return {
      ok: false,
      message:
        "The app couldn’t confirm a response from Resend. Check your connection and Resend Logs before trying again.",
    };
  }
}

export function sendTeamInvitation(
  config: ReturnType<typeof getResendConfig>,
  input: {
    email: string;
    url: string;
    role: string;
    wedding: string;
    id: string;
  },
) {
  return sendEmail(config, {
    to: input.email,
    subject: "You’re invited to join a Marry Mint wedding team",
    text: `You’re invited to help plan ${input.wedding} as ${input.role}.\n\nOpen this private invitation: ${input.url}\n\nSign in or create an account with this email address. The invitation expires in 7 days.`,
    idempotencyKey: `wedding-team-invite/${input.id}`,
  });
}

export function sendPasswordReset(
  config: ReturnType<typeof getResendConfig>,
  input: { email: string; url: string; id: string },
) {
  return sendEmail(config, {
    to: input.email,
    subject: "Reset your Marry Mint password",
    text: `Use this private link to reset your password:\n\n${input.url}\n\nThe link expires in 30 minutes and works once. If you didn’t request a reset, you can ignore this email.`,
    idempotencyKey: `password-reset/${input.id}`,
  });
}
