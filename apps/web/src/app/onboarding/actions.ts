"use server";

import { redirect } from "next/navigation";
import { parseForm, type FormState } from "@lc/core/lib/forms";
import { getCurrentUser } from "@lc/core/lib/auth/session";
import { createClient } from "@lc/core/lib/supabase/server";
import { tenantUrl, urlConfig } from "@lc/core/lib/urls";
import { createInstitutionSchema, slugProblem } from "@lc/core/lib/validation/institution";
import type { ValidationKey } from "@lc/core/lib/validation/messages";

export type SlugCheck = {
  slug: string;
  status: "available" | "unavailable";
  reason?: ValidationKey;
};

/**
 * The live "is this address free?" check. It answers yes or no only, for signed-in people only
 * (the database function refuses anyone else), and never says who owns an address.
 */
export async function checkSlug(raw: string): Promise<SlugCheck> {
  const slug = String(raw).trim().toLowerCase();
  const problem = slugProblem(slug);
  if (problem) return { slug, status: "unavailable", reason: problem };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_slug_available", { p_slug: slug });
  if (error || data !== true) return { slug, status: "unavailable", reason: "slugTaken" };
  return { slug, status: "available" };
}

type Field = "name" | "kind" | "countryCode" | "timezone" | "slug";

export async function createInstitution(
  _prev: FormState<Field>,
  formData: FormData,
): Promise<FormState<Field>> {
  const keepValues = ["name", "kind", "countryCode", "timezone", "slug"];
  const parsed = parseForm(createInstitutionSchema, formData, { keepValues });
  if (!parsed.ok) return parsed.state;
  const { name, kind, countryCode, timezone, slug } = parsed.data;
  const values = { name, kind, countryCode, timezone, slug };

  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "somethingWentWrong", values };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_institution", {
    p_name: name,
    p_slug: slug,
    p_kind: kind,
    p_country_code: countryCode,
    p_timezone: timezone,
  });
  if (error || !data) {
    // 23505: someone took the address since the live check. 23514: the database's own rules.
    if (error?.code === "23505") {
      return { status: "error", fieldErrors: { slug: ["slugTaken"] }, values };
    }
    if (error?.code === "23514") {
      return { status: "error", fieldErrors: { slug: ["slugInvalid"] }, values };
    }
    return { status: "error", message: "somethingWentWrong", values };
  }

  // Opening the app next time lands in this institution.
  await supabase.rpc("set_last_institution", { p_institution_id: data.id });
  redirect(tenantUrl(urlConfig(), data.slug, "/?created=1"));
}
