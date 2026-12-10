/** Request header that carries the institution subdomain from the proxy to the app. */
export const TENANT_HEADER = "x-lc-tenant";

// Same rules as the `institutions.slug` check in the database.
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
const RESERVED = new Set([
  "www",
  "app",
  "api",
  "admin",
  "auth",
  "login",
  "signup",
  "account",
  "accounts",
  "billing",
  "dashboard",
  "mail",
  "email",
  "smtp",
  "static",
  "assets",
  "cdn",
  "status",
  "docs",
  "help",
  "support",
  "blog",
  "dev",
  "staging",
  "test",
  "demo",
  "learningcoral",
  "learning-coral",
]);

/**
 * The institution slug in a Host header, e.g. "greenfield" for "greenfield.learningcoral.com".
 * Returns null for the root domain, other domains, nested subdomains and reserved names.
 */
export function tenantFromHost(
  host: string | null | undefined,
  rootDomain: string | undefined,
): string | null {
  if (!host || !rootDomain) return null;
  const normalizedHost = host.trim().toLowerCase().replace(/\.$/, "");
  const root = rootDomain.trim().toLowerCase().replace(/\.$/, "");
  const suffix = `.${root}`;
  if (!normalizedHost.endsWith(suffix)) return null;
  const subdomain = normalizedHost.slice(0, -suffix.length);
  if (!SLUG_PATTERN.test(subdomain) || RESERVED.has(subdomain)) return null;
  return subdomain;
}
