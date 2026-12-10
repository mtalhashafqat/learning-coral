import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-redirect";

describe("safeNextPath", () => {
  it("keeps paths on this site, with their query", () => {
    expect(safeNextPath("/invite")).toBe("/invite");
    expect(safeNextPath("/account/password?tab=1")).toBe("/account/password?tab=1");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "javascript:alert(1)",
    "evil",
    "/\tevil",
    "",
    undefined,
    42,
  ])("falls back for %s", (value) => {
    expect(safeNextPath(value, "/home")).toBe("/home");
  });

  it("drops the fragment", () => {
    expect(safeNextPath("/invite#token")).toBe("/invite");
  });
});
