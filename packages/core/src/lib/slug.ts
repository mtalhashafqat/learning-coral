/**
 * Rules for an institution's address (`<slug>.<domain>`). They mirror the database's
 * `private.is_valid_slug()`; keep the two lists the same.
 */
export const SLUG_MIN_LENGTH = 3;
export const SLUG_MAX_LENGTH = 63;
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;

/** Names used by the platform itself (hosts, pages, common service names). */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "about",
  "account",
  "accounts",
  "admin",
  "api",
  "app",
  "apps",
  "assets",
  "auth",
  "billing",
  "blog",
  "careers",
  "cdn",
  "community",
  "contact",
  "dashboard",
  "demo",
  "dev",
  "docs",
  "email",
  "files",
  "forum",
  "ftp",
  "help",
  "id",
  "images",
  "img",
  "imap",
  "internal",
  "jobs",
  "learning-coral",
  "learningcoral",
  "legal",
  "login",
  "mail",
  "media",
  "mx",
  "news",
  "ns1",
  "ns2",
  "onboarding",
  "platform",
  "pop",
  "press",
  "preview",
  "pricing",
  "privacy",
  "prod",
  "production",
  "root",
  "sandbox",
  "security",
  "signin",
  "signup",
  "smtp",
  "sso",
  "stage",
  "staging",
  "static",
  "status",
  "support",
  "system",
  "terms",
  "test",
  "webmail",
  "www",
]);

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug) && !slug.includes("--") && !RESERVED_SLUGS.has(slug);
}

/** A starting suggestion from an institution's name, e.g. "St. Mary's School" -> "st-marys-school". */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/g, "");
}
