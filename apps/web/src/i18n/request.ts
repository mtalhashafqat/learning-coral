import { getRequestConfig } from "next-intl/server";
import { defaultLocale } from "./config";

// English is the only locale today, so nothing here reads the request: pages can stay static.
// When more languages ship, pick the locale from the user's profile or a cookie here.
export default getRequestConfig(async () => {
  const locale = defaultLocale;
  return {
    locale,
    // Dates are shown in UTC until institutions' own time zones are wired in.
    timeZone: "UTC",
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
