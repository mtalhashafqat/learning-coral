import "server-only";
import { cookies } from "next/headers";

/**
 * A pending invitation token, kept in an httpOnly cookie while the invitee signs in or signs up
 * (possibly confirming their email in between). It is strictly necessary for the flow the
 * user started, so it needs no consent. One hour, then it is gone.
 */
export const INVITE_COOKIE = "lc_invite";
const TOKEN_PATTERN = /^[0-9a-f]{64}$/;

export function isInviteToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

export async function readInviteToken(): Promise<string | null> {
  const value = (await cookies()).get(INVITE_COOKIE)?.value;
  return isInviteToken(value) ? value : null;
}

export async function storeInviteToken(token: string) {
  (await cookies()).set(INVITE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
}

export async function clearInviteToken() {
  (await cookies()).delete(INVITE_COOKIE);
}
