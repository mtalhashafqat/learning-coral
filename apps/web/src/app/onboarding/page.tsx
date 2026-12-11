import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Skeleton } from "@lc/ui/components/skeleton";
import { requireUser } from "@lc/core/lib/auth/session";
import { countryOptions, timeZoneOptions } from "@lc/core/lib/countries";
import { idUrl, urlConfig } from "@lc/core/lib/urls";
import { OnboardingForm } from "./onboarding-form";

export async function generateMetadata() {
  const t = await getTranslations("Onboarding");
  return { title: t("metaTitle") };
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[36rem] w-full" />}>
      <Onboarding />
    </Suspense>
  );
}

async function Onboarding() {
  // Reading the session first makes this request-time, before any environment is read.
  const user = await requireUser(() => redirect(idUrl(urlConfig(), "/continue")));
  const config = urlConfig();
  const locale = await getLocale();
  const host = new URL(config.webUrl).host;

  return (
    <OnboardingForm
      name={user.displayName}
      countries={countryOptions(locale)}
      timeZones={timeZoneOptions().map((zone) => ({
        value: zone,
        label: zone.replaceAll("_", " "),
      }))}
      // Shown as it will look on the real domain, also on previews (which use ?tenant=).
      addressSuffix={`.${host}`}
      accountUrl={idUrl(config)}
    />
  );
}
