import { isValidSlug } from "./slug";
import { ONBOARDING_HOST_LABEL } from "./urls";

/** Request header that carries the institution (slug) from the proxy to the pages. */
export const TENANT_HEADER = "x-lc-tenant";

export type HostKind =
  { kind: "tenant"; slug: string } | { kind: "onboarding" } | { kind: "other" };

/**
 * What a Host header points at, given the web app's own host (e.g. "learningcoral.com" or
 * "localhost:3000"): an institution's subdomain, onboarding, or anything else.
 */
export function classifyHost(host: string | null | undefined, webHost: string): HostKind {
  if (!host) return { kind: "other" };
  const normalizedHost = host.trim().toLowerCase().replace(/\.$/, "");
  const suffix = `.${webHost.trim().toLowerCase()}`;
  if (!normalizedHost.endsWith(suffix)) return { kind: "other" };
  const label = normalizedHost.slice(0, -suffix.length);
  if (label === ONBOARDING_HOST_LABEL) return { kind: "onboarding" };
  if (isValidSlug(label)) return { kind: "tenant", slug: label };
  return { kind: "other" };
}
