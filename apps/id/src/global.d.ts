import type messages from "../messages/en.json";
import type { Locale } from "./i18n/config";

// Makes every translation key type-checked: a missing or misspelled key fails `tsc`.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
