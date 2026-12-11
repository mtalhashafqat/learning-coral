import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@lc/core/lib/safe-redirect";
import { updateSession } from "@lc/core/lib/supabase/proxy";
import { isGuestOnlyPath, isPublicPath } from "@/lib/routes";

/**
 * Runs before every page of the sign-in app: refreshes the Supabase session and sends people to
 * the right side of the sign-in wall. These redirects are a fast first pass; pages check the
 * session again on the server.
 */
export async function proxy(request: NextRequest) {
  const { response, signedIn } = await updateSession(request, new Headers(request.headers));
  const { pathname, search } = request.nextUrl;

  if (!signedIn && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return redirectWithCookies(url, response);
  }

  // Signed in already: no sign-in form, straight on (to `next` if it was given, e.g. a handoff).
  if (signedIn && isGuestOnlyPath(pathname)) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"), "/continue");
    return redirectWithCookies(new URL(next, request.url), response);
  }

  return response;
}

/** A redirect that keeps any auth cookies the session refresh just set. */
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  redirect.headers.set("cache-control", from.headers.get("cache-control") ?? "no-store");
  return redirect;
}

export const config = {
  // Everything except Next.js internals and static files.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt)$).*)",
  ],
};
