import { describe, expect, it } from "vitest";
import {
  type UrlConfig,
  idUrl,
  isWebAppUrl,
  onboardingUrl,
  tenantUrl,
  withSignInSync,
} from "./urls";

const prod: UrlConfig = {
  idUrl: "https://id.learningcoral.com",
  webUrl: "https://learningcoral.com",
  tenantMode: "subdomain",
};
const local: UrlConfig = {
  idUrl: "http://id.localhost:3002",
  webUrl: "http://localhost:3000",
  tenantMode: "subdomain",
};
const preview: UrlConfig = {
  idUrl: "https://lc-id.vercel.app",
  webUrl: "https://lc-web.vercel.app",
  tenantMode: "query",
};

describe("app addresses", () => {
  it("builds school, onboarding and id addresses", () => {
    expect(tenantUrl(prod, "greenfield")).toBe("https://greenfield.learningcoral.com/");
    expect(tenantUrl(local, "greenfield", "/x?y=1")).toBe("http://greenfield.localhost:3000/x?y=1");
    expect(tenantUrl(preview, "greenfield")).toBe("https://lc-web.vercel.app/?tenant=greenfield");
    expect(onboardingUrl(prod)).toBe("https://onboarding.learningcoral.com/");
    expect(onboardingUrl(preview)).toBe("https://lc-web.vercel.app/onboarding");
    expect(idUrl(local, "/sign-in")).toBe("http://id.localhost:3002/sign-in");
  });

  it("only treats the school app's own addresses as safe destinations", () => {
    expect(isWebAppUrl(prod, "https://greenfield.learningcoral.com/home")).toBe(true);
    expect(isWebAppUrl(prod, "https://onboarding.learningcoral.com/")).toBe(true);
    expect(isWebAppUrl(local, "http://greenfield.localhost:3000/")).toBe(true);
    expect(isWebAppUrl(preview, "https://lc-web.vercel.app/?tenant=x")).toBe(true);
    for (const url of [
      "https://learningcoral.com/",
      "https://id.learningcoral.com/",
      "https://admin.learningcoral.com/",
      "http://greenfield.learningcoral.com/",
      "https://greenfield.learningcoral.com:8443/",
      "https://user:pw@greenfield.learningcoral.com/",
      "https://greenfield.learningcoral.com.evil.com/",
      "https://evil.com/",
      "javascript:alert(1)",
      "not a url",
    ]) {
      expect(isWebAppUrl(prod, url), url).toBe(false);
    }
    expect(isWebAppUrl(preview, "https://other.vercel.app/")).toBe(false);
  });
});

describe("withSignInSync", () => {
  it("marks a school app address to take over the id app's account", () => {
    expect(withSignInSync("https://greenfield.learningcoral.com/")).toBe(
      "https://greenfield.learningcoral.com/?lc_sync=1",
    );
    expect(withSignInSync("https://web.vercel.app/?tenant=greenfield&joined=1")).toBe(
      "https://web.vercel.app/?tenant=greenfield&joined=1&lc_sync=1",
    );
  });
});
