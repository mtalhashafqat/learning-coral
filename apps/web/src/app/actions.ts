"use server";

import { redirect } from "next/navigation";
import { createClient } from "@lc/core/lib/supabase/server";
import { idUrl, urlConfig } from "@lc/core/lib/urls";

/** Ends this address's session, then the central one (which signs out every institution). */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(idUrl(urlConfig(), "/sign-out"));
}
