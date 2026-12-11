import "server-only";
import { headers } from "next/headers";
import { TENANT_HEADER } from "@lc/core/lib/tenant";

/** The institution this request is for, as worked out by the proxy (never from the browser). */
export async function getTenantSlug(): Promise<string | null> {
  return (await headers()).get(TENANT_HEADER);
}
