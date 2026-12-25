import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { environment: "node", env: { APP_SECRET: "test-secret-that-is-long-enough-000", PGLITE_DIR: "memory://", AI_API_KEY: "test" } },
});
