/** Cookie (on the school app's address) holding the `state` of a sign-in handoff in progress. */
export const HANDOFF_COOKIE_PREFIX = "lc_handoff_";
export const HANDOFF_STATE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** One cookie per handoff, so two tabs signing in at once don't overwrite each other. */
export function handoffCookieName(state: string) {
  return `${HANDOFF_COOKIE_PREFIX}${state.slice(0, 12)}`;
}

/** 256 random bits, URL-safe. */
export function newHandoffState() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
