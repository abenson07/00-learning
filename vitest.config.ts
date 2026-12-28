import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["{app,components,lib,scripts,supabase,tests,review}/**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/*.db.test.ts"],
    setupFiles: ["./tests/setup.ts"],
    environment: "node",
  },
});
