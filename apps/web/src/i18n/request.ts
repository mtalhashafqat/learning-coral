import { getRequestConfig } from "next-intl/server";
import { defaultLocale } from "@lc/core/lib/i18n/config";
import { withCoreMessages } from "@lc/core/lib/i18n/messages";

// English is the only locale today, so nothing here reads the request: pages can stay static.
// When more languages ship, pick the locale from the user's profile or a cookie here.
export default getRequestConfig(async () => {
  const locale = defaultLocale;
  const appMessages = (await import(`../../messages/${locale}.json`)).default;
  return {
    locale,
    // Dates are shown in UTC until institutions' own time zones are wired in.
    timeZone: "UTC",
    messages: withCoreMessages(appMessages),
  };
});
