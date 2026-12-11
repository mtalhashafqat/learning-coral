import Link from "next/link";
import { useTranslations } from "next-intl";
import { CookieSettingsButton } from "@/components/cookie-consent";

export function SiteFooter() {
  const t = useTranslations("Footer");
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 text-sm text-muted-foreground">
        <span>{t("copyright")}</span>
        <nav aria-label={t("label")} className="ms-auto flex items-center gap-4">
          <Link href="/cookies" className="hover:text-foreground">
            {t("cookies")}
          </Link>
          <CookieSettingsButton />
        </nav>
      </div>
    </footer>
  );
}
