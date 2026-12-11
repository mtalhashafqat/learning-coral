import { describe, expect, it } from "vitest";
import { parseForm } from "../forms";
import { createInstitutionSchema, slugProblem } from "./institution";

function formData(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("creating an institution", () => {
  it("accepts a complete form and normalises the slug", () => {
    const result = parseForm(
      createInstitutionSchema,
      formData({
        name: " Greenfield School ",
        kind: "school",
        countryCode: "PK",
        timezone: "Asia/Karachi",
        slug: " Greenfield ",
      }),
    );
    expect(result).toEqual({
      ok: true,
      data: {
        name: "Greenfield School",
        kind: "school",
        countryCode: "PK",
        timezone: "Asia/Karachi",
        slug: "greenfield",
      },
    });
  });

  it("explains each problem", () => {
    const result = parseForm(
      createInstitutionSchema,
      formData({ name: "G", kind: "castle", countryCode: "XX", timezone: "Mars/Base", slug: "a" }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.state.fieldErrors).toEqual({
      name: ["nameTooShort"],
      kind: ["kindRequired"],
      countryCode: ["countryRequired"],
      timezone: ["timezoneInvalid"],
      slug: ["slugTooShort"],
    });
  });

  it.each([
    ["ab", "slugTooShort"],
    ["x".repeat(64), "slugTooLong"],
    ["admin", "slugReserved"],
    ["a--b", "slugInvalid"],
    ["-abc", "slugInvalid"],
    ["greenfield", null],
  ])("slug %s -> %s", (slug, problem) => {
    expect(slugProblem(slug)).toBe(problem);
  });
});

describe("time zones", () => {
  it("lists UTC and maps browser spellings of it", async () => {
    const { normalizeTimeZone, timeZoneOptions, isTimeZone } = await import("../countries");
    expect(timeZoneOptions()).toContain("UTC");
    expect(normalizeTimeZone("Etc/UTC")).toBe("UTC");
    expect(normalizeTimeZone("Asia/Karachi")).toBe("Asia/Karachi");
    expect(isTimeZone("UTC")).toBe(true);
  });
});
