import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@lc/ui/components/button";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <main
      id="main"
      className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center"
    >
      <p className="text-sm font-medium text-muted-foreground">404</p>
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="max-w-md text-muted-foreground">{t("body")}</p>
      <Button asChild>
        <Link href="/">{t("home")}</Link>
      </Button>
    </main>
  );
}
