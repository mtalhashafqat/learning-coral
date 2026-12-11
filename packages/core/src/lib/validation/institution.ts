import { z } from "zod";
import { isCountryCode, isTimeZone } from "../countries";
import { RESERVED_SLUGS, SLUG_MAX_LENGTH, SLUG_MIN_LENGTH, isValidSlug } from "../slug";
import { Constants } from "../supabase/database.types";
import type { ValidationKey } from "./messages";

const msg = (key: ValidationKey) => ({ error: key });

/** Why a slug can't be used (format only; whether it's taken needs the database). */
export function slugProblem(slug: string): ValidationKey | null {
  if (slug.length < SLUG_MIN_LENGTH) return "slugTooShort";
  if (slug.length > SLUG_MAX_LENGTH) return "slugTooLong";
  if (RESERVED_SLUGS.has(slug)) return "slugReserved";
  if (!isValidSlug(slug)) return "slugInvalid";
  return null;
}

export const slugSchema = z
  .string(msg("required"))
  .trim()
  .toLowerCase()
  .superRefine((slug, ctx) => {
    const problem = slugProblem(slug);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });

export const createInstitutionSchema = z.object({
  name: z
    .string(msg("required"))
    .trim()
    .min(2, msg("nameTooShort"))
    .max(200, msg("institutionNameTooLong")),
  kind: z.enum(Constants.public.Enums.institution_kind, msg("kindRequired")),
  countryCode: z.string(msg("countryRequired")).refine(isCountryCode, msg("countryRequired")),
  timezone: z.string(msg("timezoneInvalid")).refine(isTimeZone, msg("timezoneInvalid")),
  slug: slugSchema,
});
