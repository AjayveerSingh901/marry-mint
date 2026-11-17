import "server-only";
import { z } from "zod";

const authSchema = z.object({
  SESSION_SECRET: z.string().regex(/^[a-f0-9]{64}$/i),
});

export function getAuthConfig(
  source: Record<string, string | undefined> = process.env,
) {
  const result = authSchema.safeParse(source);
  if (!result.success)
    throw new Error("Invalid authentication configuration: SESSION_SECRET");
  return { sessionSecret: result.data.SESSION_SECRET };
}
