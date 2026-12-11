import { describe, expect, it } from "vitest";
import { isGuestOnlyPath, isPublicPath } from "./routes";

describe("route access", () => {
  it("lets anyone open sign-in pages, email links, invitations, handoff and sign-out", () => {
    for (const path of ["/sign-in", "/sign-up", "/forgot-password", "/check-email"]) {
      expect(isPublicPath(path)).toBe(true);
      expect(isGuestOnlyPath(path)).toBe(true);
    }
    for (const path of [
      "/auth/confirm",
      "/auth/callback",
      "/link",
      "/invite",
      "/cookies",
      "/handoff",
      "/sign-out",
    ]) {
      expect(isPublicPath(path)).toBe(true);
      expect(isGuestOnlyPath(path)).toBe(false);
    }
  });

  it("keeps the account pages behind sign-in", () => {
    for (const path of ["/", "/password", "/continue", "/sign-inx", "/auth"]) {
      expect(isPublicPath(path)).toBe(false);
    }
  });
});
