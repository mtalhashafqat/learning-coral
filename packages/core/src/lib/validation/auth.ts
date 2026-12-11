import { z } from "zod";
import type { ValidationKey } from "./messages";

const msg = (key: ValidationKey) => ({ error: key });

export const emailSchema = z
  .string(msg("required"))
  .trim()
  .min(1, msg("required"))
  .max(254, msg("emailInvalid"))
  .pipe(z.email(msg("emailInvalid")))
  .transform((email) => email.toLowerCase());

/**
 * Same rules as the hosted Supabase Auth settings: at least 10 characters with lower case,
 * upper case and a digit. 72 is bcrypt's limit.
 */
export const newPasswordSchema = z
  .string(msg("required"))
  .min(10, msg("passwordTooShort"))
  .max(72, msg("passwordTooLong"))
  .regex(/[a-z]/, msg("passwordNeedsLower"))
  .regex(/[A-Z]/, msg("passwordNeedsUpper"))
  .regex(/[0-9]/, msg("passwordNeedsDigit"));

export const PASSWORD_MIN_LENGTH = 10;

export const signInSchema = z.object({
  email: emailSchema,
  // Don't apply the new-password rules here: older passwords must still be able to sign in.
  password: z.string(msg("required")).min(1, msg("required")).max(72, msg("passwordTooLong")),
  next: z.string().optional(),
});

export const signUpSchema = z.object({
  displayName: z
    .string(msg("required"))
    .trim()
    .min(2, msg("nameTooShort"))
    .max(100, msg("nameTooLong")),
  email: emailSchema,
  password: newPasswordSchema,
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const updatePasswordSchema = z
  .object({ password: newPasswordSchema, confirmPassword: z.string(msg("required")) })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    ...msg("passwordsDontMatch"),
  });
