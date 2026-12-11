import "server-only";
import { tenantUrl, urlConfig, withSignInSync } from "@lc/core/lib/urls";
import { createClient } from "@lc/core/lib/supabase/server";
import { readInviteToken } from "./invite-cookie";

/**
 * Where a signed-in person goes next: a pending invitation first, then their last active
 * institution (or their first one), and "Get started" when they don't belong to any institution
 * yet (joining by invitation, or setting up a new institution).
 * Addresses in the web app take over this account on arrival (see withSignInSync).
 */
export async function homeDestination(): Promise<string> {
  if (await readInviteToken()) return "/invite";
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_home_institution");
  if (error) throw new Error("Could not load the home institution", { cause: error });
  const home = data[0];
  return home ? withSignInSync(tenantUrl(urlConfig(), home.slug)) : "/get-started";
}
