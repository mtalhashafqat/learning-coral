import { expect, it } from "vitest";
import { HANDOFF_STATE_PATTERN, handoffCookieName, newHandoffState } from "./handoff";

it("creates unpredictable, URL-safe states with their own cookie", () => {
  const a = newHandoffState();
  const b = newHandoffState();
  expect(a).toMatch(HANDOFF_STATE_PATTERN);
  expect(a).not.toBe(b);
  expect(handoffCookieName(a)).toBe(`lc_handoff_${a.slice(0, 12)}`);
});
