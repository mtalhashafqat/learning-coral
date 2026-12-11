import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "../env";
import type { Database } from "./database.types";

/**
 * Refreshes the Supabase session for this request and reports whether someone is signed in.
 * Returns the response to continue with; it carries any refreshed auth cookies.
 */
export async function updateSession(request: NextRequest, requestHeaders: Headers) {
  const env = publicEnv();
  let response = NextResponse.next({ request: { headers: requestHeaders } });

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          // Pass the refreshed cookies on to the page being rendered...
          requestHeaders.set("cookie", request.cookies.toString());
          response = NextResponse.next({ request: { headers: requestHeaders } });
          // ...and back to the browser.
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          // Headers that stop CDNs from caching a response that sets auth cookies.
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  // Don't put code between creating the client and this call: it refreshes an expired session.
  // getClaims() verifies the access token's signature, unlike getSession().
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { response, signedIn: false };

  // A valid signature doesn't mean the session still exists: it may have been signed out on
  // another app or device ("everywhere"), or the account suspended. Ask the database.
  const { data: active, error } = await supabase.rpc("session_is_active");
  if (error) {
    // Can't tell right now: treat as signed out for this request, but keep the cookies.
    return { response, signedIn: false };
  }
  if (!active) {
    // Ended elsewhere: drop this app's cookies too.
    await supabase.auth.signOut({ scope: "local" });
    return { response, signedIn: false };
  }
  return { response, signedIn: true };
}
