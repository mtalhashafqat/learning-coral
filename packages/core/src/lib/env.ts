import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  // Where the sign-in app lives, e.g. https://id.learningcoral.com or http://id.localhost:3002.
  NEXT_PUBLIC_ID_URL: z.url(),
  // Base address of the web app. With subdomains, institutions live at <slug>.<host of this URL>
  // and onboarding at onboarding.<host>: http://localhost:3000 gives greenfield.localhost:3000.
  NEXT_PUBLIC_WEB_URL: z.url(),
  // "subdomain" in production and locally. "query" for hosts without wildcard subdomains
  // (Vercel *.vercel.app previews): the institution is picked with ?tenant=<slug> instead.
  NEXT_PUBLIC_TENANT_MODE: z.enum(["subdomain", "query"]).default("subdomain"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

let cached: PublicEnv | undefined;

/**
 * The apps' public configuration, checked on first use so a missing value fails loudly instead of
 * half-working. Only public values live here; server secrets are read where they are used.
 */
export function publicEnv(): PublicEnv {
  cached ??= publicEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_ID_URL: process.env.NEXT_PUBLIC_ID_URL,
    NEXT_PUBLIC_WEB_URL: process.env.NEXT_PUBLIC_WEB_URL,
    NEXT_PUBLIC_TENANT_MODE: process.env.NEXT_PUBLIC_TENANT_MODE || undefined,
  });
  return cached;
}
