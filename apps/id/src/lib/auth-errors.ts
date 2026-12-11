/**
 * Supabase Auth answers with error codes (https://supabase.com/docs/guides/auth/debugging/error-codes).
 * Every one we can meet is turned into one of our own messages here, so a person never sees
 * Supabase's raw text and never a blank failure.
 */

/** Messages about a whole form, keys under `Forms`. */
export type AuthFormMessage =
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "emailRateLimited"
  | "rateLimited"
  | "accountUnavailable"
  | "signupDisabled"
  | "reauthenticate"
  | "signInFirst"
  | "networkError"
  | "somethingWentWrong";

type AuthErrorLike = { code?: string | null; status?: number | null; name?: string | null };

export function authFormMessage(error: AuthErrorLike): AuthFormMessage {
  switch (error.code) {
    case "invalid_credentials":
    case "user_not_found":
      // One message for a wrong email or a wrong password, so nobody can probe for accounts.
      return "invalidCredentials";
    case "email_not_confirmed":
      return "emailNotConfirmed";
    case "over_email_send_rate_limit":
      return "emailRateLimited";
    case "over_request_rate_limit":
    case "over_sms_send_rate_limit":
      return "rateLimited";
    case "user_banned":
      return "accountUnavailable";
    case "signup_disabled":
    case "email_provider_disabled":
      return "signupDisabled";
    case "reauthentication_needed":
    case "reauthentication_not_valid":
      return "reauthenticate";
    case "session_not_found":
    case "session_expired":
    case "refresh_token_not_found":
    case "refresh_token_already_used":
    case "no_authorization":
      return "signInFirst";
  }
  if (error.status === 429) return "rateLimited";
  // supabase-js reports a request that never reached the server with status 0.
  if (error.name === "AuthRetryableFetchError" || error.status === 0) return "networkError";
  return "somethingWentWrong";
}

/** Why an email link didn't work, keys under `Auth.link.reasons`. */
export type LinkProblem = "expired" | "otherBrowser" | "accountUnavailable" | "invalid";

export function linkProblem(code: string | null | undefined): LinkProblem {
  switch (code) {
    // Supabase uses otp_expired for links that expired and links that were already used.
    case "otp_expired":
    case "flow_state_expired":
    case "flow_state_not_found":
      return "expired";
    // The link finished in a different browser from the one that asked for it.
    case "bad_code_verifier":
    case "pkce_code_verifier_not_found":
      return "otherBrowser";
    case "user_banned":
      return "accountUnavailable";
    default:
      return "invalid";
  }
}

export const LINK_PROBLEMS: readonly LinkProblem[] = [
  "expired",
  "otherBrowser",
  "accountUnavailable",
  "invalid",
];

export function isLinkProblem(value: string | null | undefined): value is LinkProblem {
  return LINK_PROBLEMS.includes(value as LinkProblem);
}

/** What an email link was for; it decides where the link leads and what "send again" sends. */
export type LinkFlow = "signup" | "recovery";

export function linkFlow(value: string | null | undefined): LinkFlow {
  return value === "recovery" ? "recovery" : "signup";
}
