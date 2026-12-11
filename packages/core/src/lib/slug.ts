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

/**
 * Cleans what someone types or pastes into the web address field. People often paste a whole
 * address ("https://www.greenfield.edu.pk/home"), so only its first part is kept, and
 * `trimmed` says so the form can explain. Spaces and underscores become hyphens and other
 * characters are dropped; a trailing hyphen stays so typing "green-" isn't fought.
 */
export function normalizeSlugInput(raw: string): { slug: string; trimmed: boolean } {
  let value = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  let trimmed = false;

  const withoutScheme = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  if (withoutScheme !== value) trimmed = true;
  value = withoutScheme;

  const slash = value.indexOf("/");
  if (slash !== -1) {
    value = value.slice(0, slash);
    trimmed = true;
  }
  if (value.includes(".")) {
    const labels = value.split(".").filter(Boolean);
    value = (labels[0] === "www" ? labels[1] : labels[0]) ?? "";
    trimmed = true;
  }

  value = value
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, SLUG_MAX_LENGTH);
  return { slug: value, trimmed };
}
