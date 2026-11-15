import "server-only";
import { z } from "zod";

const appOriginSchema = z
  .string()
  .url()
  .refine((value) => {
    try {
      const url = new URL(value);

      return (
        ["http:", "https:"].includes(url.protocol) &&
        url.username === "" &&
        url.password === "" &&
        url.pathname === "/" &&
        url.search === "" &&
        url.hash === ""
      );
    } catch {
      return false;
    }
  }, "Use an HTTP(S) origin without credentials, a path, query parameters, or a fragment")
  .transform((value) => new URL(value).origin);

const envSchema = z.object({
  NEXT_PUBLIC_APP_URL: appOriginSchema.default("http://localhost:3000"),
});

export function parseEnv(source: Record<string, string | undefined>) {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const fields = [
      ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
    ];

    // Never echo environment values: a malformed value could contain credentials.
    throw new Error(`Invalid application configuration: ${fields.join(", ")}`);
  }

  return {
    appUrl: result.data.NEXT_PUBLIC_APP_URL,
  };
}

export const env = parseEnv(process.env);
