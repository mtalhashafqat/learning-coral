import { NextResponse } from "next/server";
import { getCurrentUser } from "@lc/core/lib/auth/session";
import { homeDestination } from "@/lib/destination";

/** Sends a signed-in person where they belong: invitation, last active school or onboarding. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  const destination = user ? await homeDestination() : "/sign-in";
  return NextResponse.redirect(new URL(destination, request.url), {
    headers: { "Cache-Control": "no-store" },
  });
}
