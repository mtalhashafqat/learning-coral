import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BuildingIcon, MailIcon, PlusIcon } from "lucide-react";
import { Button } from "@lc/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@lc/ui/components/card";
import { requireUser } from "@lc/core/lib/auth/session";
import { onboardingUrl, urlConfig, withSignInSync } from "@lc/core/lib/urls";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account.getStarted");
  return { title: t("title") };
}

/**
 * Where people who don't belong to any institution land after signing in. Nobody picks a role
 * here: people join through their institution's invitation (the role comes from it), and only
 * someone setting up a new institution goes on to onboarding (and becomes its owner).
 */
export default async function GetStartedPage() {
  const user = await requireUser(() => redirect("/sign-in?next=/get-started"));
  const t = await getTranslations("Account.getStarted");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("heading", { name: user.displayName })}</h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <MailIcon className="size-5 text-muted-foreground" aria-hidden="true" />
            <CardTitle>
              <h2>{t("join.title")}</h2>
            </CardTitle>
            <CardDescription>{t("join.description")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm text-muted-foreground">
            <p>{t("join.steps")}</p>
            <p>{t("join.noInvitation", { email: user.email })}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <BuildingIcon className="size-5 text-muted-foreground" aria-hidden="true" />
            <CardTitle>
              <h2>{t("create.title")}</h2>
            </CardTitle>
            <CardDescription>{t("create.description")}</CardDescription>
          </CardHeader>
          <CardFooter className="mt-auto">
            <Button asChild>
              <a href={withSignInSync(onboardingUrl(urlConfig()))}>
                <PlusIcon data-icon="inline-start" aria-hidden="true" />
                {t("create.action")}
              </a>
            </Button>
          </CardFooter>
        </Card>
      </div>

      <p className="text-sm text-muted-foreground">
        {t("signedInAs", { email: user.email })}{" "}
        <Link href="/" className="underline underline-offset-4">
          {t("account")}
        </Link>
      </p>
    </div>
  );
}
