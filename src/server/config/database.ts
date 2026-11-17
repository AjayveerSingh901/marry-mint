import "server-only";
import { z } from "zod";

const databaseSchema = z.object({
  MONGODB_URI: z
    .string()
    .trim()
    .regex(/^mongodb(?:\+srv)?:\/\/[^\s<>]+$/),
  MONGODB_DB_NAME: z.string().trim().min(1),
});

// Validate when database access is requested, keeping public pages credential-free.
export function getDatabaseConfig(
  source: Record<string, string | undefined> = process.env,
) {
  const result = databaseSchema.safeParse(source);
  if (!result.success) {
    const fields = [
      ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
    ];
    throw new Error(`Invalid database configuration: ${fields.join(", ")}`);
  }
  return { uri: result.data.MONGODB_URI, dbName: result.data.MONGODB_DB_NAME };
}
