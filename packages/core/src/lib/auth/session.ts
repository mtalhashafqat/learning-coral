import "server-only";
import { cache } from "react";
import { createClient } from "../supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
};

/**
 * The signed-in user, or null. This is the authoritative check (the proxy's redirect is only a
 * fast first pass): it verifies the session token on every request. Cached per request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", claims.sub)
    .maybeSingle();

  const email = typeof claims.email === "string" ? claims.email : "";
  return {
    id: claims.sub,
    email,
    displayName: profile?.display_name?.trim() || email,
  };
});

/**
 * The signed-in user. Everyone else goes through `onSignedOut`, which must redirect (each app
 * knows where: the sign-in page in the id app, the sign-in handoff in the school app).
 */
export async function requireUser(onSignedOut: () => never): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) onSignedOut();
  return user;
}
