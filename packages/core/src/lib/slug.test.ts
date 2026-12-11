import { describe, expect, it } from "vitest";
import { isValidSlug, normalizeSlugInput, slugify } from "./slug";

describe("slugs", () => {
  it("accepts lowercase letters, digits and single inner hyphens", () => {
    expect(isValidSlug("greenfield")).toBe(true);
    expect(isValidSlug("st-marys-2")).toBe(true);
  });

  it.each(["ab", "-abc", "abc-", "a--b", "ABC", "a_b", "a.b", "x".repeat(64), "admin", "id"])(
    "rejects %s",
    (slug) => expect(isValidSlug(slug)).toBe(false),
  );

  it("suggests a slug from a name", () => {
    expect(slugify("St. Mary's School")).toBe("st-marys-school");
    expect(slugify("  École Élémentaire  ")).toBe("ecole-elementaire");
    expect(slugify("الأكاديمية")).toBe("");
  });
});

it("reserves the same names as the database", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const { resolve } = await import("node:path");
  // Tests run from packages/core.
  const dir = resolve(process.cwd(), "../../supabase/migrations");
  const file = readdirSync(dir).find((name) => name.endsWith("_onboarding.sql"));
  const sql = readFileSync(resolve(dir, file!), "utf8");
  const list = sql.slice(sql.indexOf("<> all (array["), sql.indexOf("]);"));
  const inDatabase = new Set([...list.matchAll(/'([a-z0-9-]+)'/g)].map((match) => match[1]));
  const { RESERVED_SLUGS } = await import("./slug");
  expect(inDatabase).toEqual(new Set(RESERVED_SLUGS));
});

describe("cleaning the web address field", () => {
  it.each([
    ["greenfield", "greenfield", false],
    ["Green Field", "green-field", false],
    ["green_field", "green-field", false],
    ["green-", "green-", false],
    ["greenfield.learningcoral.com", "greenfield", true],
    ["https://www.greenfield.edu.pk/home", "greenfield", true],
    ["http://greenfield", "greenfield", true],
    ["greenfield/about", "greenfield", true],
    ["École!", "ecole", false],
  ])("%s -> %s", (raw, slug, trimmed) => {
    expect(normalizeSlugInput(raw)).toEqual({ slug, trimmed });
  });
});
