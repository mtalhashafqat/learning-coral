"use server";

import { redirect } from "next/navigation";
import { type FormState, parseForm } from "@lc/core/lib/forms";
import { safeNextPath } from "@lc/core/lib/safe-redirect";
import { createClient } from "@lc/core/lib/supabase/server";
import {
  forgotPasswordSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from "@lc/core/lib/validation/auth";
import { authFormMessage } from "@/lib/auth-errors";
import { here } from "@/lib/here";
import { clearPendingEmail, storePendingEmail } from "@/lib/pending-email";

// Every action validates its input on the server, whatever the browser checked, and answers
// with translation keys only (see lib/auth-errors.ts). Supabase's own text never reaches the page.

/** Where Supabase's email links send the browser after checking them. */
const callbackUrl = (flow: "signup" | "recovery") => here(`/auth/callback?flow=${flow}`).toString();

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(signInSchema, formData, { keepValues: ["email"] });
  if (!parsed.ok) return parsed.state;
  const { email, password, next } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { status: "error", message: authFormMessage(error), values: { email } };

  await clearPendingEmail();
  // /continue picks the destination: a pending invitation, the last active institution or Get started.
  // `next` is often a route handler that leads to another app (a handoff), so open it as a page.
  return { status: "success", redirectTo: safeNextPath(next, "/continue") };
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(signUpSchema, formData, { keepValues: ["displayName", "email"] });
  if (!parsed.ok) return parsed.state;
  const { displayName, email, password } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName }, emailRedirectTo: callbackUrl("signup") },
  });
  if (error) {
    const values = { displayName, email };
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: ["passwordTooShort"] }, values };
    }
    if (error.code === "email_address_invalid") {
      return { status: "error", fieldErrors: { email: ["emailInvalid"] }, values };
    }
    return { status: "error", message: authFormMessage(error), values };
  }

  // Signing up again with an email that was never confirmed: Supabase doesn't reliably send a
  // new link, so ask for one. (An already confirmed account gets nothing, and the page looks the
  // same either way, so nobody can tell which emails have accounts.)
  const user = data.user;
  const isNew = user && Date.now() - Date.parse(user.created_at) < 30_000;
  if (user && !isNew && !user.email_confirmed_at && (user.identities?.length ?? 0) > 0) {
    await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: callbackUrl("signup") },
    });
  }

  await storePendingEmail(email);
  redirect("/check-email");
}

export async function resendConfirmation(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(forgotPasswordSchema, formData, { keepValues: ["email"] });
  if (!parsed.ok) return parsed.state;
  const { email } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: callbackUrl("signup") },
  });
  // Only "slow down" is worth telling; anything else gets the same answer as success, so the
  // button can't be used to find out which emails have accounts.
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
    return { status: "error", message: authFormMessage(error), values: { email } };
  }
  await storePendingEmail(email);
  return { status: "success", message: "confirmationResent", values: { email } };
}

export async function requestPasswordReset(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseForm(forgotPasswordSchema, formData, { keepValues: ["email"] });
  if (!parsed.ok) return parsed.state;
  const { email } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: callbackUrl("recovery"),
  });
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
    return { status: "error", message: authFormMessage(error), values: { email } };
  }
  // Same answer whether or not the account exists.
  return { status: "success", message: "resetLinkSent", values: { email } };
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
    return { status: "error", message: authFormMessage(error) };
  }
  return { status: "success", message: "passwordUpdated" };
}
