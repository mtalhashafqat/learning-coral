import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@lc/core/lib/supabase/server";
import { linkProblem } from "@/lib/auth-errors";
import { here } from "@/lib/here";

const ALLOWED_TYPES: EmailOtpType[] = ["email", "signup", "recovery", "email_change"];
const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

/**
 * For our own email templates (once we send email through our own SMTP): links that carry a
 * token hash straight to us instead of through Supabase first. Same outcomes as
 * /auth/callback: confirmed -> sign in, reset -> choose a password, problem -> explain.
 * The destination is fixed per link type, so the link can't be bent into an open redirect.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const flow = type === "recovery" ? "recovery" : "signup";

  if (!tokenHash || !type || !ALLOWED_TYPES.includes(type)) {
    return NextResponse.redirect(here(`/link?flow=${flow}&problem=invalid`), { headers: noStore });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    return NextResponse.redirect(here(`/link?flow=${flow}&problem=${linkProblem(error.code)}`), {
      headers: noStore,
    });
  }
  if (type === "recovery") return NextResponse.redirect(here("/password"), { headers: noStore });
  if (type === "email_change") return NextResponse.redirect(here("/"), { headers: noStore });

  // Confirmed. Everyone signs in once after confirming, so end the session the link created.
  await supabase.auth.signOut({ scope: "local" });
  return NextResponse.redirect(here("/sign-in?confirmed=1"), { headers: noStore });
}
