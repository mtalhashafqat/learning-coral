import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@lc/core/lib/supabase/server";
import { linkFlow, linkProblem } from "@/lib/auth-errors";
import { here } from "@/lib/here";

const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

/**
 * Where Supabase's own email links land after Supabase has checked them. `flow` is ours (set
 * when the email was requested); `code` or `error_code` comes from Supabase.
 *
 * - Sign-up confirmation: the email is confirmed by the time we get here. We don't sign the
 *   person in: everyone signs in once after confirming, so it clearly feels done.
 * - Password reset: the code is exchanged for a session in this browser, then the person
 *   chooses a new password.
 * - Problems: a page that says what went wrong and offers a new link. Supabase sometimes puts
 *   the error after `#`, which servers never see, so with nothing to go on we still send the
 *   browser to that page: a redirect keeps the `#` part, and the page reads it there.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const flow = linkFlow(params.get("flow"));
  const problemPage = (problem?: string) =>
    NextResponse.redirect(here(`/link?flow=${flow}${problem ? `&problem=${problem}` : ""}`), {
      headers: noStore,
    });

  const errorCode = params.get("error_code") ?? params.get("error");
  if (errorCode) return problemPage(linkProblem(errorCode));

  const code = params.get("code");
  if (!code) return problemPage();

  if (flow === "signup") {
    return NextResponse.redirect(here("/sign-in?confirmed=1"), { headers: noStore });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return problemPage(linkProblem(error.code));
  return NextResponse.redirect(here("/password"), { headers: noStore });
}
