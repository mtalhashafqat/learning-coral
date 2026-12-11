import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const r = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@lc\/ui\/(.*)$/, replacement: r("../../packages/ui/src/$1") },
      { find: /^@\/(.*)$/, replacement: r("./src/$1") },
      // Lets server-side helpers be unit tested; the real guard still applies in Next.js builds.
      { find: "server-only", replacement: r("./src/test/empty-module.ts") },
    ],
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
  },
});
