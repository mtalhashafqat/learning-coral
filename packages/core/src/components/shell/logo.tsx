import Link from "next/link";
import { useTranslations } from "next-intl";

export function Logo() {
  const t = useTranslations("App");
  return (
    <Link href="/" className="rounded-md text-base font-semibold tracking-tight">
      {t("name")}
    </Link>
  );
}
