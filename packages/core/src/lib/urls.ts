import { publicEnv } from "./env";
import { isValidSlug } from "./slug";

/** How the apps find each other. Built from the environment by `urlConfig()`. */
export type UrlConfig = {
  idUrl: string;
  webUrl: string;
  tenantMode: "subdomain" | "query";
};

export const ONBOARDING_HOST_LABEL = "onboarding";
/** Query parameter that picks the institution when subdomains aren't available. */
export const TENANT_QUERY_PARAM = "tenant";
/**
 * Query parameter on a web app address that makes it sign in again through the id app, even
 * when it already has a session. The id app adds it to every link into the web app, so the
 * web app always uses the account that is signed in at the id app (someone may have switched
 * accounts there since).
 */
export const SYNC_SIGN_IN_PARAM = "lc_sync";

export function urlConfig(): UrlConfig {
  const env = publicEnv();
  return {
    idUrl: env.NEXT_PUBLIC_ID_URL,
    webUrl: env.NEXT_PUBLIC_WEB_URL,
    tenantMode: env.NEXT_PUBLIC_TENANT_MODE,
  };
}

function withPath(base: URL, path: string) {
  const url = new URL(path, base);
  return url;
}

function onSubdomain(webUrl: string, label: string) {
  const url = new URL(webUrl);
  url.hostname = `${label}.${url.hostname}`;
  return url;
}

/** Address of an institution's app, e.g. https://greenfield.learningcoral.com/path. */
export function tenantUrl(config: UrlConfig, slug: string, path = "/"): string {
  if (config.tenantMode === "query") {
    const url = withPath(new URL(config.webUrl), path);
    url.searchParams.set(TENANT_QUERY_PARAM, slug);
    return url.toString();
  }
  return withPath(onSubdomain(config.webUrl, slug), path).toString();
}

/** Address of onboarding (creating an institution). */
export function onboardingUrl(config: UrlConfig, path = "/"): string {
  if (config.tenantMode === "query") {
    const suffix = path === "/" ? "" : path;
    return withPath(new URL(config.webUrl), `/onboarding${suffix}`).toString();
  }
  return withPath(onSubdomain(config.webUrl, ONBOARDING_HOST_LABEL), path).toString();
}

/** The same web app address, set to take over the id app's current account on arrival. */
export function withSignInSync(raw: string): string {
  const url = new URL(raw);
  url.searchParams.set(SYNC_SIGN_IN_PARAM, "1");
  return url.toString();
}

/** Address of a page in the sign-in app. */
export function idUrl(config: UrlConfig, path = "/"): string {
  return withPath(new URL(config.idUrl), path).toString();
}

/**
 * Whether a URL belongs to the web app (an institution or onboarding), so the sign-in app may send a
 * signed-in person there. Anything else (other sites, the sign-in app, admin) is refused.
 */
export function isWebAppUrl(config: UrlConfig, raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.username || url.password) return false;
  const web = new URL(config.webUrl);
  if (url.protocol !== web.protocol || url.port !== web.port) return false;
  if (config.tenantMode === "query") return url.hostname === web.hostname;

  const suffix = `.${web.hostname}`;
  if (!url.hostname.endsWith(suffix)) return false;
  const label = url.hostname.slice(0, -suffix.length);
  return label === ONBOARDING_HOST_LABEL || isValidSlug(label);
}
