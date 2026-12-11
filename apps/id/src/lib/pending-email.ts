import "server-only";
import { cookies } from "next/headers";
import { emailSchema } from "@lc/core/lib/validation/auth";

/**
 * The email someone just signed up with, so "Resend email" on the check-email page works
 * without typing it again. httpOnly, one hour, strictly necessary for the step they started.
 */
export const PENDING_EMAIL_COOKIE = "lc_signup_email";

export async function storePendingEmail(email: string) {
  (await cookies()).set(PENDING_EMAIL_COOKIE, email, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
}

export async function readPendingEmail(): Promise<string | null> {
  const parsed = emailSchema.safeParse((await cookies()).get(PENDING_EMAIL_COOKIE)?.value);
  return parsed.success ? parsed.data : null;
}

export async function clearPendingEmail() {
  (await cookies()).delete(PENDING_EMAIL_COOKIE);
}
