import { NextResponse } from "next/server";
import { createClient } from "@lc/core/lib/supabase/server";
import { here } from "@/lib/here";

/**
 * Signs out everywhere: ends every session of this account (all schools, all devices). Sessions
 * in the school apps can't refresh after this, and their current access ends within the access
 * token's lifetime. The school app's own sign-out ends its session first, then comes here.
 */
async function signOutEverywhere() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  return NextResponse.redirect(here("/sign-in"), {
    status: 303,
    headers: { "Cache-Control": "no-store" },
  });
}

export const GET = signOutEverywhere;
export const POST = signOutEverywhere;
