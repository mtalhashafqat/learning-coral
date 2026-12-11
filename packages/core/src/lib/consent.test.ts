import { describe, expect, it } from "vitest";
import { CONSENT_COOKIE, parseConsent, serializeConsent } from "./consent";

describe("cookie consent", () => {
  it("round-trips a choice", () => {
    const cookie = serializeConsent({ analytics: true }, true).split(";")[0]!;
    expect(parseConsent(`other=1; ${cookie}`)).toEqual({ version: 1, analytics: true });
    const essential = serializeConsent({ analytics: false }, false).split(";")[0]!;
    expect(parseConsent(essential)).toEqual({ version: 1, analytics: false });
  });

  it("asks again when nothing, garbage or an older version is stored", () => {
    expect(parseConsent("")).toBeNull();
    expect(parseConsent(`${CONSENT_COOKIE}=yes`)).toBeNull();
    expect(parseConsent(`${CONSENT_COOKIE}=v0.analytics-1`)).toBeNull();
  });

  it("sets a long-lived, same-site cookie, secure on https", () => {
    const cookie = serializeConsent({ analytics: false }, true);
    expect(cookie).toContain("Max-Age=15552000");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Secure");
    expect(serializeConsent({ analytics: false }, false)).not.toContain("Secure");
  });
});
