import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@lc/core/lib/supabase/server";
import { here } from "@/lib/here";

const ALLOWED_TYPES: EmailOtpType[] = ["email", "signup", "recovery", "email_change"];

/**
 * Where the links in Supabase's emails land (sign-up confirmation, password reset, email
 * change). It checks the one-time token and signs the person in. The destination is fixed per
 * link type, so the link can't be bent into an open redirect.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const to = (pathname: string) => here(pathname);

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      if (type === "recovery") return NextResponse.redirect(to("/password"));
      // /continue picks the destination: a pending invitation, a school or onboarding.
      return NextResponse.redirect(to("/continue"));
    }
  }

  return NextResponse.redirect(to("/sign-in?error=link"));
}
