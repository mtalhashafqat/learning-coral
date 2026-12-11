import { describe, expect, it } from "vitest";
import { tenantFromHost } from "./tenant";

describe("tenantFromHost", () => {
  const root = "learningcoral.com";

  it("reads the institution from its subdomain", () => {
    expect(tenantFromHost("greenfield.learningcoral.com", root)).toBe("greenfield");
    expect(tenantFromHost("Greenfield.LearningCoral.com.", root)).toBe("greenfield");
  });

  it("works with a port, as in local development", () => {
    expect(tenantFromHost("greenfield.localhost:3000", "localhost:3000")).toBe("greenfield");
    expect(tenantFromHost("localhost:3000", "localhost:3000")).toBeNull();
  });

  it("ignores the root domain, other domains and look-alikes", () => {
    expect(tenantFromHost("learningcoral.com", root)).toBeNull();
    expect(tenantFromHost("greenfield.example.com", root)).toBeNull();
    expect(tenantFromHost("greenfield.evil-learningcoral.com", root)).toBeNull();
    expect(tenantFromHost("greenfieldlearningcoral.com", root)).toBeNull();
  });

  it("rejects nested subdomains, reserved names and invalid labels", () => {
    expect(tenantFromHost("a.b.learningcoral.com", root)).toBeNull();
    expect(tenantFromHost("www.learningcoral.com", root)).toBeNull();
    expect(tenantFromHost("admin.learningcoral.com", root)).toBeNull();
    expect(tenantFromHost("ab.learningcoral.com", root)).toBeNull();
    expect(tenantFromHost("-school.learningcoral.com", root)).toBeNull();
    expect(tenantFromHost("school_1.learningcoral.com", root)).toBeNull();
  });

  it("is off without a host or a configured root domain", () => {
    expect(tenantFromHost(null, root)).toBeNull();
    expect(tenantFromHost("greenfield.learningcoral.com", undefined)).toBeNull();
  });
});
