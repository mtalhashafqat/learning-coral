import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Button } from "@lc/ui/components/button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("SignInFailed");
  return { title: t("title") };
}

/** Shown when a sign-in handoff can't finish (expired, used twice, or cookies blocked). */
export default function SignInFailedPage() {
  const t = useTranslations("SignInFailed");
  return (
    <main
      id="main"
      className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center"
    >
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="max-w-md text-muted-foreground">{t("body")}</p>
      <Button asChild>
        <Link href="/">{t("retry")}</Link>
      </Button>
    </main>
  );
}
