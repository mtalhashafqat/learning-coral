import { NextResponse, type NextRequest } from "next/server";
import { isValidSlug } from "@lc/core/lib/slug";
import { updateSession } from "@lc/core/lib/supabase/proxy";
import { TENANT_HEADER, classifyHost } from "@lc/core/lib/tenant";
import {
  SYNC_SIGN_IN_PARAM,
  TENANT_QUERY_PARAM,
  idUrl,
  onboardingUrl,
  urlConfig,
} from "@lc/core/lib/urls";
import { handoffCookieName, newHandoffState } from "@/lib/handoff";

/** Pages that work without a session on this address. */
const PUBLIC_PATHS = ["/auth/", "/cookies"];
/** Remembers the institution on hosts without subdomains (previews), set from ?tenant=. */
const TENANT_COOKIE = "lc_tenant";

/**
 * Runs before every page of the web app:
 * 1. Works out which institution (subdomain, or ?tenant= on previews) or onboarding this is.
 * 2. Refreshes the Supabase session for this address.
 * 3. No session yet, or arriving from the id app (?lc_sync=1)? Starts the sign-in handoff with
 *    the id app, so this address uses the account signed in there.
 * Pages still check membership on the server; this is only the first pass.
 */
export async function proxy(request: NextRequest) {
  const config = urlConfig();
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  // Never trust a tenant header sent by the browser; only this proxy sets it.
  requestHeaders.delete(TENANT_HEADER);

  let tenant: string | null = null;
  let onboarding = false;
  let pickedTenant: string | null = null;

  if (config.tenantMode === "query") {
    // ?tenant=slug picks an institution on preview addresses; a cookie remembers it for later pages.
    // No redirect to strip it: a redirect here would break client-side navigations.
    const picked = request.nextUrl.searchParams.get(TENANT_QUERY_PARAM);
    pickedTenant = picked !== null && isValidSlug(picked) ? picked : null;
    const remembered = request.cookies.get(TENANT_COOKIE)?.value ?? "";
    tenant = pickedTenant ?? (isValidSlug(remembered) ? remembered : null);
    onboarding = pathname === "/onboarding" || pathname.startsWith("/onboarding/");
  } else {
    const host = classifyHost(request.headers.get("host"), new URL(config.webUrl).host);
    if (host.kind === "tenant") tenant = host.slug;
    onboarding = host.kind === "onboarding";
    // Onboarding pages are only reachable on the onboarding address.
    if (host.kind === "tenant" && pathname.startsWith("/onboarding")) {
      return NextResponse.redirect(onboardingUrl(config));
    }
  }

  if (tenant && !onboarding) requestHeaders.set(TENANT_HEADER, tenant);

  const { response, signedIn } = await updateSession(request, requestHeaders);
  if (pickedTenant) {
    response.cookies.set(TENANT_COOKIE, pickedTenant, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  }
  const isPublic = PUBLIC_PATHS.some((path) => pathname.startsWith(path));

  // Coming from the id app: take over its account, which may not be the one signed in here.
  const isReadOnly = request.method === "GET" || request.method === "HEAD";
  if (request.nextUrl.searchParams.has(SYNC_SIGN_IN_PARAM) && isReadOnly && !isPublic) {
    const target = new URL(request.url);
    target.searchParams.delete(SYNC_SIGN_IN_PARAM);
    return startHandoff(target.toString(), config.idUrl, response, request);
  }

  if (!signedIn && !isPublic) {
    if (!isReadOnly) return new NextResponse(null, { status: 401 });
    return startHandoff(request.url, config.idUrl, response, request);
  }

  // The bare address isn't an institution: let the id app pick one (or onboarding).
  if (signedIn && !tenant && !onboarding && !isPublic) {
    return withSessionCookies(NextResponse.redirect(idUrl(config, "/continue")), response);
  }

  // onboarding.<domain>/x is served by the /onboarding/x pages.
  if (onboarding && config.tenantMode === "subdomain" && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = `/onboarding${pathname === "/" ? "" : pathname}`;
    return withSessionCookies(
      NextResponse.rewrite(url, { request: { headers: requestHeaders } }),
      response,
    );
  }

  return response;
}

/** Sends the visitor to the id app, which signs them in (if needed) and back to `returnTo`. */
function startHandoff(
  returnTo: string,
  idBase: string,
  session: NextResponse,
  request: NextRequest,
) {
  const state = newHandoffState();
  const url = new URL("/handoff", idBase);
  url.searchParams.set("return_to", returnTo);
  url.searchParams.set("state", state);
  const redirect = withSessionCookies(NextResponse.redirect(url), session);
  redirect.cookies.set(handoffCookieName(state), state, {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    path: "/auth/handoff",
    maxAge: 60 * 10,
  });
  return redirect;
}

/** Copies refreshed auth cookies (and no-cache headers) onto another response. */
function withSessionCookies(target: NextResponse, from: NextResponse) {
  for (const cookie of from.cookies.getAll()) target.cookies.set(cookie);
  target.headers.set("cache-control", from.headers.get("cache-control") ?? "no-store");
  return target;
}

export const config = {
  // Everything except Next.js internals and static files.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt)$).*)",
  ],
};
