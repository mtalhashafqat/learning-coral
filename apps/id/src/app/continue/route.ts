import { NextResponse } from "next/server";
import { getCurrentUser } from "@lc/core/lib/auth/session";
import { homeDestination } from "@/lib/destination";
import { here } from "@/lib/here";

/** Sends a signed-in person where they belong: invitation, last active institution or onboarding. */
export async function GET() {
  const user = await getCurrentUser();
  const destination = user ? await homeDestination() : "/sign-in";
  return NextResponse.redirect(here(destination), {
    headers: { "Cache-Control": "no-store" },
  });
}
