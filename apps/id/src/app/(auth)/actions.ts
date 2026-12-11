"use server";

import { redirect } from "next/navigation";
import { readInviteToken } from "@/lib/auth/invite-cookie";
import { type FormState, parseForm } from "@/lib/forms";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from "@/lib/validation/auth";

// Every action validates its input on the server, whatever the browser checked, and answers
// with translation keys only. Supabase error text is never passed to the page.

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(signInSchema, formData, { keepValues: ["email"] });
  if (!parsed.ok) return parsed.state;
  const { email, password, next } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      status: "error",
      // One message for a wrong email or password, so the form can't be used to find accounts.
      message:
        error.code === "email_not_confirmed"
          ? "emailNotConfirmed"
          : error.status === 429
            ? "rateLimited"
            : "invalidCredentials",
      values: { email },
    };
  }

  const fallback = (await readInviteToken()) ? "/invite" : "/";
  redirect(safeNextPath(next, fallback));
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(signUpSchema, formData, { keepValues: ["displayName", "email"] });
  if (!parsed.ok) return parsed.state;
  const { displayName, email, password } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) {
    const values = { displayName, email };
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: ["passwordTooShort"] }, values };
    }
    return {
      status: "error",
      message: error.status === 429 ? "rateLimited" : "somethingWentWrong",
      values,
    };
  }

  // Supabase answers the same way when the email already has an account, so nobody can probe
  // which emails are registered. Either way, the next step is in the inbox.
  redirect("/check-email");
}

export async function requestPasswordReset(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseForm(forgotPasswordSchema, formData, { keepValues: ["email"] });
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email);
  if (error?.status === 429) {
    return { status: "error", message: "rateLimited", values: { email: parsed.data.email } };
  }
  // Same answer whether or not the account exists.
  return { status: "success", message: "resetLinkSent" };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(updatePasswordSchema, formData);
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return { status: "error", fieldErrors: { password: ["passwordSameAsOld"] } };
    }
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: ["passwordTooShort"] } };
    }
    return {
      status: "error",
      message: error.code === "reauthentication_needed" ? "reauthenticate" : "somethingWentWrong",
    };
  }
  return { status: "success", message: "passwordUpdated" };
}

export async function signOut() {
  const supabase = await createClient();
  // "local" ends this browser's session only; other devices stay signed in.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/sign-in");
}
