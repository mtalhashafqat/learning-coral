import "server-only";
import { after } from "next/server";
import type { CurrentUser } from "@lc/core/lib/auth/session";
import { type InstitutionWithRoles, getMyInstitutions } from "@lc/core/lib/institutions";
import { createClient } from "@lc/core/lib/supabase/server";
import { getTenantSlug } from "./tenant-context";

/**
 * The institution this address is for, if the signed-in person belongs to it (null otherwise).
 * Opening one makes it their last active institution, which signing in opens next time. That's
 * recorded after the response is sent, so it never slows the page down, and only for members.
 */
export async function getCurrentInstitution(
  user: CurrentUser,
): Promise<InstitutionWithRoles | null> {
  const tenant = await getTenantSlug();
  if (!tenant) return null;
  const institution = (await getMyInstitutions(user.id)).find((i) => i.slug === tenant) ?? null;
  if (institution) {
    const supabase = await createClient();
    after(async () => {
      await supabase.rpc("set_last_institution", { p_institution_id: institution.id });
    });
  }
  return institution;
}
