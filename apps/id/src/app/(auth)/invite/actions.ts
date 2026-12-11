"use server";

import { redirect } from "next/navigation";
import { tenantUrl, urlConfig, withSignInSync } from "@lc/core/lib/urls";
import { getCurrentUser } from "@lc/core/lib/auth/session";
import {
  clearInviteToken,
  isInviteToken,
  readInviteToken,
  storeInviteToken,
} from "@/lib/invite-cookie";
import type { FormState } from "@lc/core/lib/forms";
import { createClient } from "@lc/core/lib/supabase/server";
import { homeDestination } from "@/lib/destination";

/**
 * Keeps the token from an invitation link while the person signs in or signs up. The link puts
 * the token after "#", which browsers never send to servers, so it stays out of request logs.
 */
export async function rememberInvite(token: string): Promise<boolean> {
  if (!isInviteToken(token)) return false;
  await storeInviteToken(token);
  return true;
}

export type AcceptInviteState = FormState;

// The database raises these messages (see supabase/migrations/*_invitations.sql).
const ERROR_KEYS: [RegExp, string][] = [
  [/already been used/i, "inviteUsed"],
  [/revoked/i, "inviteRevoked"],
  [/expired/i, "inviteExpired"],
  [/different email/i, "inviteWrongEmail"],
  [/not active/i, "inviteInstitutionInactive"],
  [/not found/i, "inviteNotFound"],
];

export async function acceptInvite(): Promise<AcceptInviteState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "signInFirst" };

  const token = await readInviteToken();
  if (!token) return { status: "error", message: "inviteNotFound" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error) {
    const key = ERROR_KEYS.find(([pattern]) => pattern.test(error.message))?.[1];
    // Keep the token when the fix is on the person's side (e.g. signing in with the right email).
    if (key !== "inviteWrongEmail") await clearInviteToken();
    return { status: "error", message: key ?? "somethingWentWrong" };
  }

  await clearInviteToken();
  // Straight into the institution they just joined, which becomes their last active one.
  await supabase.rpc("set_last_institution", { p_institution_id: data.institution_id });
  const { data: institution } = await supabase
    .from("institutions")
    .select("slug")
    .eq("id", data.institution_id)
    .single();
  // An absolute address in the web app, which the browser opens as a page. (A redirect to a
  // route handler here, like /continue, would be fetched in the background instead.)
  redirect(
    institution
      ? withSignInSync(tenantUrl(urlConfig(), institution.slug, "/?joined=1"))
      : await homeDestination(),
  );
}
