import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(
        new URL("./vitest.server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    include:
      mode === "gallery-database"
        ? ["src/modules/gallery/server/quota.integration.ts"]
        : mode === "gallery-s3"
          ? ["src/server/storage/s3.integration.ts"]
          : mode === "auth-database"
            ? ["src/modules/auth/server/registration.integration.ts"]
            : mode === "database"
              ? ["src/server/db/connection.integration.ts"]
              : ["src/**/*.test.ts"],
    clearMocks: true,
  },
}));
