import { describe, expect, it } from "vitest";
import { isGuestOnlyPath, isPublicPath } from "./routes";

describe("route access", () => {
  it("lets anyone open sign-in, auth callbacks, invitations and the cookie notice", () => {
    for (const path of ["/sign-in", "/sign-up", "/forgot-password", "/check-email"]) {
      expect(isPublicPath(path)).toBe(true);
      expect(isGuestOnlyPath(path)).toBe(true);
    }
    for (const path of ["/auth/confirm", "/invite", "/cookies"]) {
      expect(isPublicPath(path)).toBe(true);
      expect(isGuestOnlyPath(path)).toBe(false);
    }
  });

  it("keeps everything else behind sign-in", () => {
    for (const path of ["/", "/account/password", "/sign-inx", "/invitedfoo", "/auth"]) {
      expect(isPublicPath(path)).toBe(false);
    }
  });
});
