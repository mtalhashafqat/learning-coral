import { describe, expect, it } from "vitest";
import { authFormMessage, linkFlow, linkProblem } from "./auth-errors";

describe("Supabase errors become our messages", () => {
  it.each([
    [{ code: "invalid_credentials" }, "invalidCredentials"],
    [{ code: "user_not_found" }, "invalidCredentials"],
    [{ code: "email_not_confirmed" }, "emailNotConfirmed"],
    [{ code: "over_email_send_rate_limit", status: 429 }, "emailRateLimited"],
    [{ code: "over_request_rate_limit", status: 429 }, "rateLimited"],
    [{ status: 429 }, "rateLimited"],
    [{ code: "user_banned" }, "accountUnavailable"],
    [{ code: "signup_disabled" }, "signupDisabled"],
    [{ code: "reauthentication_needed" }, "reauthenticate"],
    [{ code: "session_not_found" }, "signInFirst"],
    [{ name: "AuthRetryableFetchError", status: 0 }, "networkError"],
    [{ code: "something_new" }, "somethingWentWrong"],
    [{}, "somethingWentWrong"],
  ])("%j -> %s", (error, key) => {
    expect(authFormMessage(error)).toBe(key);
  });

  it.each([
    ["otp_expired", "expired"],
    ["flow_state_not_found", "expired"],
    ["flow_state_expired", "expired"],
    ["bad_code_verifier", "otherBrowser"],
    ["pkce_code_verifier_not_found", "otherBrowser"],
    ["user_banned", "accountUnavailable"],
    ["access_denied", "invalid"],
    [null, "invalid"],
  ])("link error %s -> %s", (code, problem) => {
    expect(linkProblem(code)).toBe(problem);
  });

  it("only knows two link flows", () => {
    expect(linkFlow("recovery")).toBe("recovery");
    expect(linkFlow("signup")).toBe("signup");
    expect(linkFlow("anything")).toBe("signup");
  });
});
