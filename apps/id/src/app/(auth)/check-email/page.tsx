import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { MailIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@lc/ui/components/card";
import { Separator } from "@lc/ui/components/separator";
import { readPendingEmail } from "@/lib/pending-email";
import { ResendConfirmation } from "@/components/resend-confirmation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.checkEmail");
  return { title: t("title") };
}

export default async function CheckEmailPage() {
  const t = await getTranslations("Auth.checkEmail");
  return (
    <Card>
      <CardHeader>
        <MailIcon className="mb-2 size-6 text-muted-foreground" aria-hidden="true" />
        <CardTitle>
          <h1>{t("title")}</h1>
        </CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Separator />
        <p className="text-sm text-muted-foreground">{t("notArrived")}</p>
        {/* The email comes from a cookie, so it's read per request. */}
        <Suspense>
          <Resend />
        </Suspense>
      </CardContent>
      <CardFooter>
        <Link href="/sign-in" className="text-sm underline underline-offset-4">
          {t("back")}
        </Link>
      </CardFooter>
    </Card>
  );
}

async function Resend() {
  return <ResendConfirmation email={await readPendingEmail()} />;
}
