import { type NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@lc/core/lib/auth/session";
import { isWebAppUrl, urlConfig } from "@lc/core/lib/urls";
import { createAdminClient } from "@/lib/admin";
import { here } from "@/lib/here";

const STATE_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;
const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

/**
 * Signs a person in to a school app address (a school, or onboarding) from their central
 * session here, like "Sign in with Google":
 *
 * 1. The school app sends people without a session here with `return_to` (where they were
 *    going) and `state` (a random value it also stored in a cookie on its own address).
 * 2. Signed out? They sign in first and come back.
 * 3. We create a one-time sign-in code for that person and send them to the school app's
 *    /auth/handoff with it. The code works once, for that person only.
 * 4. The school app checks `state` against its cookie (so nobody can push their own code onto
 *    someone else's browser) and swaps the code for its own session.
 *
 * Only addresses of the school app are accepted, never other sites.
 */
export async function GET(request: NextRequest) {
  const returnTo = request.nextUrl.searchParams.get("return_to") ?? "";
  const state = request.nextUrl.searchParams.get("state") ?? "";
  if (!STATE_PATTERN.test(state) || !isWebAppUrl(urlConfig(), returnTo)) {
    return NextResponse.redirect(here("/"), { headers: noStore });
  }

  const user = await getCurrentUser();
  if (!user) {
    const signIn = here("/sign-in");
    signIn.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(signIn, { headers: noStore });
  }

  const { data, error } = await createAdminClient().auth.admin.generateLink({
    type: "magiclink",
    email: user.email,
  });
  if (error || !data.properties?.hashed_token) {
    throw new Error("Could not create a sign-in code", { cause: error });
  }

  const destination = new URL(returnTo);
  const target = new URL("/auth/handoff", destination);
  target.searchParams.set("code", data.properties.hashed_token);
  target.searchParams.set("state", state);
  target.searchParams.set("next", `${destination.pathname}${destination.search}`);
  return NextResponse.redirect(target, { status: 303, headers: noStore });
}
