import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Same rules as the apps (React, hooks, accessibility via jsx-a11y, TypeScript).
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // This package has no pages; the rule only applies inside a Next.js app.
  { rules: { "@next/next/no-html-link-for-pages": "off" } },
]);
