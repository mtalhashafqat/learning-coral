import Link from "next/link";
import { useTranslations } from "next-intl";
import { Wordmark } from "@lc/ui/components/wordmark";

export function Logo() {
  const t = useTranslations("App");
  return (
    <Link href="/" className="flex items-center rounded-md">
      <Wordmark title={t("name")} className="h-[1.375rem]" />
    </Link>
  );
}
