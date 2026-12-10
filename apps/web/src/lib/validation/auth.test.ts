import { describe, expect, it } from "vitest";
import { parseForm } from "@/lib/forms";
import messages from "../../../messages/en.json";
import { signUpSchema, updatePasswordSchema } from "./auth";
import { validationKeys } from "./messages";

function formData(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("sign-up validation", () => {
  it("accepts good input and normalises the email", () => {
    const result = parseForm(
      signUpSchema,
      formData({ displayName: " Ada ", email: " Ada@Example.COM ", password: "Correct1horse" }),
    );
    expect(result).toEqual({
      ok: true,
      data: { displayName: "Ada", email: "ada@example.com", password: "Correct1horse" },
    });
  });

  it("returns translation keys per field, and never echoes the password", () => {
    const result = parseForm(
      signUpSchema,
      formData({ displayName: "A", email: "not-an-email", password: "short" }),
      { keepValues: ["displayName", "email"] },
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.state.fieldErrors).toEqual({
      displayName: ["nameTooShort"],
      email: ["emailInvalid"],
      password: ["passwordTooShort", "passwordNeedsUpper", "passwordNeedsDigit"],
    });
    expect(result.state.values).toEqual({ displayName: "A", email: "not-an-email" });
  });

  it("treats missing fields as required", () => {
    const result = parseForm(signUpSchema, new FormData());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.state.fieldErrors?.email).toEqual(["required"]);
  });
});

describe("new password validation", () => {
  it("requires both entries to match", () => {
    const result = parseForm(
      updatePasswordSchema,
      formData({ password: "Correct1horse", confirmPassword: "Correct1hors" }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.state.fieldErrors).toEqual({ confirmPassword: ["passwordsDontMatch"] });
  });
});

it("has an English message for every validation key", () => {
  for (const key of validationKeys) {
    expect(messages.Validation[key], key).toBeTruthy();
  }
});
