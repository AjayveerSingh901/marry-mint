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
      mode === "auth-database"
        ? ["src/modules/auth/server/registration.integration.ts"]
        : mode === "database"
          ? ["src/server/db/connection.integration.ts"]
          : mode === "local-r2"
            ? ["src/server/storage/r2-local.integration.ts"]
            : ["src/**/*.test.ts"],
    clearMocks: true,
  },
}));
