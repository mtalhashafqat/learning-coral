import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@lc/core/lib/env";

/**
 * Supabase with the secret key: bypasses row-level security. Only the sign-in handoff uses it,
 * and only this app (its own Vercel project) has the key. Never import it from a page.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient(publicEnv().NEXT_PUBLIC_SUPABASE_URL, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
