import type appMessages from "../messages/en.json";
import type coreMessages from "@lc/core/messages/en.json";
import type { Locale } from "@lc/core/lib/i18n/config";

// Makes every translation key type-checked: a missing or misspelled key fails `tsc`.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof coreMessages & typeof appMessages;
  }
}
