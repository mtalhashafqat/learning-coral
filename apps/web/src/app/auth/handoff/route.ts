import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { safeNextPath } from "@lc/core/lib/safe-redirect";
import { createClient } from "@lc/core/lib/supabase/server";
import { HANDOFF_STATE_PATTERN, handoffCookieName } from "@/lib/handoff";
import { getTenantSlug } from "@/lib/tenant-context";

const CODE_PATTERN = /^[A-Za-z0-9_-]{16,256}$/;
const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

/**
 * The end of the sign-in handoff (see apps/id/src/app/handoff/route.ts): checks that this browser
 * started it, swaps the one-time code for a session on this address, and carries on.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code") ?? "";
  const state = params.get("state") ?? "";
  const failed = () =>
    NextResponse.redirect(new URL("/auth/sign-in-failed", request.url), { headers: noStore });

  if (!HANDOFF_STATE_PATTERN.test(state) || !CODE_PATTERN.test(code)) return failed();

  const cookieStore = await cookies();
  const cookieName = handoffCookieName(state);
  const expected = cookieStore.get(cookieName)?.value;
  cookieStore.delete({ name: cookieName, path: "/auth/handoff" });
  // A code that this browser didn't ask for is refused, so nobody can sign someone else in
  // to their own account (login CSRF).
  if (expected !== state) return failed();

  const supabase = await createClient();
  // The id app may have switched accounts: end whatever session this address had (if any) so
  // it can't be refreshed later, then take the id app's account.
  await supabase.auth.signOut({ scope: "local" });
  const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: code });
  if (error) return failed();

  // Opening a school makes it the one to come back to next time.
  const tenant = await getTenantSlug();
  if (tenant) {
    const { data } = await supabase
      .from("institutions")
      .select("id")
      .eq("slug", tenant)
      .maybeSingle();
    if (data) await supabase.rpc("set_last_institution", { p_institution_id: data.id });
  }

  return NextResponse.redirect(new URL(safeNextPath(params.get("next")), request.url), {
    headers: noStore,
  });
}
