/** Languages the web app ships. English only for now; add a locale here plus messages/<locale>.json. */
export const locales = ["en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

// Scripts written right to left. Checked by language so "ar-EG" and "ur-PK" match too.
const rtlLanguages = new Set(["ar", "arc", "ckb", "dv", "fa", "he", "ps", "sd", "ug", "ur", "yi"]);

/** The text direction for a locale, for the `dir` attribute on <html>. */
export function textDirection(locale: string): "ltr" | "rtl" {
  let language: string;
  try {
    language = new Intl.Locale(locale).language;
  } catch {
    return "ltr";
  }
  return rtlLanguages.has(language) ? "rtl" : "ltr";
}
