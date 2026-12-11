import type { Metadata } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { MailIcon } from "lucide-react";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@lc/ui/components/card";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.checkEmail");
  return { title: t("title") };
}

export default function CheckEmailPage() {
  const t = useTranslations("Auth.checkEmail");
  return (
    <Card>
      <CardHeader>
        <MailIcon className="mb-2 size-6 text-muted-foreground" aria-hidden="true" />
        <CardTitle>
          <h1>{t("title")}</h1>
        </CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Link href="/sign-in" className="text-sm underline underline-offset-4">
          {t("back")}
        </Link>
      </CardFooter>
    </Card>
  );
}
