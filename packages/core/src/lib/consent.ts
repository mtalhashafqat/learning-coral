/**
 * Cookie consent, stored in the `lc_consent` cookie for 180 days.
 *
 * Today the app sets only strictly necessary cookies (sign-in session, a pending invitation,
 * this choice), which need no consent under the GDPR and ePrivacy rules. The banner still asks
 * up front so that any optional category added later (analytics first) stays off until the
 * person allows it. Rejecting is exactly as easy as accepting.
 */
export const CONSENT_COOKIE = "lc_consent";
export const CONSENT_VERSION = 1;
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

export type Consent = { version: number; analytics: boolean };

export function parseConsent(cookieHeader: string): Consent | null {
  const raw = cookieHeader
    .split(/;\s*/)
    .find((part) => part.startsWith(`${CONSENT_COOKIE}=`))
    ?.slice(CONSENT_COOKIE.length + 1);
  const match = raw ? /^v(\d+)\.analytics-(0|1)$/.exec(decodeURIComponent(raw)) : null;
  if (!match) return null;
  const version = Number(match[1]);
  // A choice made under an older version of the banner has to be asked again.
  if (version !== CONSENT_VERSION) return null;
  return { version, analytics: match[2] === "1" };
}

export function serializeConsent(consent: Omit<Consent, "version">, secure: boolean): string {
  const value = `v${CONSENT_VERSION}.analytics-${consent.analytics ? 1 : 0}`;
  return [
    `${CONSENT_COOKIE}=${value}`,
    "Path=/",
    `Max-Age=${MAX_AGE_SECONDS}`,
    "SameSite=Lax",
    secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}
