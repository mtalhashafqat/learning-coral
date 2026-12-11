import { describe, expect, it } from "vitest";
import { classifyHost } from "./tenant";

describe("classifyHost", () => {
  const web = "learningcoral.com";

  it("reads an institution from its subdomain", () => {
    expect(classifyHost("greenfield.learningcoral.com", web)).toEqual({
      kind: "tenant",
      slug: "greenfield",
    });
    expect(classifyHost("Greenfield.LearningCoral.com.", web)).toEqual({
      kind: "tenant",
      slug: "greenfield",
    });
  });

  it("recognises onboarding", () => {
    expect(classifyHost("onboarding.learningcoral.com", web)).toEqual({ kind: "onboarding" });
  });

  it("works with a port, as in local development", () => {
    expect(classifyHost("greenfield.localhost:3000", "localhost:3000")).toEqual({
      kind: "tenant",
      slug: "greenfield",
    });
    expect(classifyHost("localhost:3000", "localhost:3000")).toEqual({ kind: "other" });
  });

  it("ignores the bare domain, other domains, look-alikes and reserved names", () => {
    for (const host of [
      "learningcoral.com",
      "greenfield.example.com",
      "greenfield.evil-learningcoral.com",
      "a.b.learningcoral.com",
      "www.learningcoral.com",
      "admin.learningcoral.com",
      "id.learningcoral.com",
      "ab.learningcoral.com",
      "school_1.learningcoral.com",
      null,
    ]) {
      expect(classifyHost(host, web), String(host)).toEqual({ kind: "other" });
    }
  });
});
