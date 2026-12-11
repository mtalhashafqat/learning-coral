/** Pages anyone can open, signed in or not. */
const PUBLIC_PATHS = ["/auth/", "/link", "/invite", "/cookies", "/handoff", "/sign-out"];
/** Pages only for signed-out visitors; signed-in people are sent on to their institution. */
const GUEST_ONLY = ["/sign-in", "/sign-up", "/forgot-password", "/check-email"];

function matches(pathname: string, path: string) {
  if (path.endsWith("/")) return pathname.startsWith(path);
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function isGuestOnlyPath(pathname: string) {
  return GUEST_ONLY.some((path) => matches(pathname, path));
}

export function isPublicPath(pathname: string) {
  return isGuestOnlyPath(pathname) || PUBLIC_PATHS.some((path) => matches(pathname, path));
}
