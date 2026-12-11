import type messages from "../messages/en.json";

// Type-checks the shared message keys used inside this package.
declare module "next-intl" {
  interface AppConfig {
    Messages: typeof messages;
  }
}
