import { NextResponse, type NextRequest } from "next/server";
import { isGuestOnlyPath, isPublicPath } from "@/lib/auth/routes";
import { publicEnv } from "@/lib/env";
import { updateSession } from "@/lib/supabase/proxy";
import { TENANT_HEADER, tenantFromHost } from "@/lib/tenant";

/**
 * Runs before every page: works out the institution from the subdomain, refreshes the
 * Supabase session, and sends people to the right side of the sign-in wall. These redirects
 * are a fast first pass; pages check the session again on the server.
 */
export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  // Never trust a tenant header sent by the browser; only this proxy sets it.
  requestHeaders.delete(TENANT_HEADER);
  const tenant = tenantFromHost(request.headers.get("host"), publicEnv().NEXT_PUBLIC_ROOT_DOMAIN);
  if (tenant) requestHeaders.set(TENANT_HEADER, tenant);

  const { response, signedIn } = await updateSession(request, requestHeaders);
  const { pathname, search } = request.nextUrl;

  if (!signedIn && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return redirectWithCookies(url, response);
  }

  if (signedIn && isGuestOnlyPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return redirectWithCookies(url, response);
  }

  return response;
}

/** A redirect that keeps any auth cookies the session refresh just set. */
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  const cacheControl = from.headers.get("cache-control");
  if (cacheControl) redirect.headers.set("cache-control", cacheControl);
  return redirect;
}

export const config = {
  // Everything except Next.js internals and static files.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt)$).*)",
  ],
};
