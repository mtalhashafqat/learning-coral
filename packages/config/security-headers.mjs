// Baseline HTTP security headers shared by the Next.js apps.
// A strict, nonce-based Content-Security-Policy is added per app once it has real content,
// because the right policy depends on which scripts, fonts and APIs the app loads.

/** @type {{ key: string; value: string }[]} */
export const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
];

/** Headers for every route, in the shape `next.config` `headers()` expects. */
export const allRoutesSecurityHeaders = async () => [
  { source: "/:path*", headers: securityHeaders },
];
