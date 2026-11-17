import "server-only";
import { z } from "zod";
import { getDatabaseConfig } from "./database";

const checkSchema = z.object({
  NODE_ENV: z
    .string()
    .optional()
    .refine((value) => value !== "production"),
  MONGODB_TEST_URI: z.string().trim().min(1),
  MONGODB_TEST_DB_NAME: z.enum(["marry_mint_dev", "marry_mint_test"]),
});

export function getDatabaseCheckConfig(
  source: Record<string, string | undefined> = process.env,
) {
  const result = checkSchema.safeParse(source);
  if (!result.success) {
    throw new Error(
      "Database check requires a dedicated MONGODB_TEST_URI and MONGODB_TEST_DB_NAME (marry_mint_dev or marry_mint_test) outside production.",
    );
  }
  return getDatabaseConfig({
    MONGODB_URI: result.data.MONGODB_TEST_URI,
    MONGODB_DB_NAME: result.data.MONGODB_TEST_DB_NAME,
  });
}
