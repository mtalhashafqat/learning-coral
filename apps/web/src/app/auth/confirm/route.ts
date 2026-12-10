import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { INVITE_COOKIE } from "@/lib/auth/invite-cookie";
import { createClient } from "@/lib/supabase/server";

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
  const to = (pathname: string) => new URL(pathname, request.nextUrl.origin);

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      if (type === "recovery") return NextResponse.redirect(to("/account/password"));
      const pendingInvite = request.cookies.has(INVITE_COOKIE);
      return NextResponse.redirect(to(pendingInvite ? "/invite" : "/"));
    }
  }

  return NextResponse.redirect(to("/sign-in?error=link"));
}
