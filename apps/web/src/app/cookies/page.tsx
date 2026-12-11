import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CookiesNotice } from "@lc/core/components/cookies-notice";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("CookiesPage");
  return { title: t("title") };
}

export default function CookiesPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 py-8">
      <CookiesNotice />
    </main>
  );
}
