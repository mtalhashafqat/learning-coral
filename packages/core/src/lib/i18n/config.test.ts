import { describe, expect, it } from "vitest";
import { textDirection } from "./config";

describe("textDirection", () => {
  it("is right to left for RTL scripts, whatever the region", () => {
    expect(textDirection("ar")).toBe("rtl");
    expect(textDirection("ur-PK")).toBe("rtl");
    expect(textDirection("he")).toBe("rtl");
  });

  it("is left to right otherwise, and for unknown input", () => {
    expect(textDirection("en")).toBe("ltr");
    expect(textDirection("de-AT")).toBe("ltr");
    expect(textDirection("not a locale!")).toBe("ltr");
  });
});
