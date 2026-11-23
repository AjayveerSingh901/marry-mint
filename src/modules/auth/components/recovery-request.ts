import { authErrorSchema } from "../contracts";

export async function postRecovery(
  path: "forgot-password" | "reset-password" | "reset-password/check",
  data: Record<string, string>,
  signal?: AbortSignal,
) {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    credentials: "same-origin",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal,
  });
  const body: unknown = await response.json().catch(() => null);
  if (response.ok)
    return body &&
      typeof body === "object" &&
      "success" in body &&
      body.success === true
      ? null
      : "INTERNAL_ERROR";
  const payload = authErrorSchema.safeParse(body);
  return payload.success ? payload.data.error.code : "INTERNAL_ERROR";
}
