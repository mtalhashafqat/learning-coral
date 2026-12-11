/** Keys under `Validation` in messages/<locale>.json. Schemas use these as their messages. */
export const validationKeys = [
  "required",
  "emailInvalid",
  "nameTooShort",
  "nameTooLong",
  "passwordTooShort",
  "passwordTooLong",
  "passwordNeedsLower",
  "passwordNeedsUpper",
  "passwordNeedsDigit",
  "passwordsDontMatch",
  "passwordSameAsOld",
] as const;

export type ValidationKey = (typeof validationKeys)[number];
