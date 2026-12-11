import "server-only";
import { onboardingUrl, tenantUrl, urlConfig, withSignInSync } from "@lc/core/lib/urls";
import { createClient } from "@lc/core/lib/supabase/server";
import { readInviteToken } from "./invite-cookie";

/**
 * Where a signed-in person goes next: a pending invitation first, then their last active
 * school (or their first one), and onboarding when they don't belong to any school yet.
 * Addresses in the school app take over this account on arrival (see withSignInSync).
 */
export async function homeDestination(): Promise<string> {
  if (await readInviteToken()) return "/invite";
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_home_institution");
  if (error) throw new Error("Could not load the home institution", { cause: error });
  const home = data[0];
  return withSignInSync(home ? tenantUrl(urlConfig(), home.slug) : onboardingUrl(urlConfig()));
}
