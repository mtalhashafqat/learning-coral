import { urlConfig } from "@lc/core/lib/urls";

/**
 * An address in this app, built from its configured public origin, never from the request's Host
 * header (which a client controls, and which Next.js rewrites for 127.0.0.1). Absolute URLs pass
 * through unchanged.
 */
export function here(pathOrUrl: string): URL {
  return new URL(pathOrUrl, urlConfig().idUrl);
}
