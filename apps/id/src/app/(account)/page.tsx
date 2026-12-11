import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BuildingIcon, KeyRoundIcon, LogOutIcon, PlusIcon } from "lucide-react";
import { Badge } from "@lc/ui/components/badge";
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
import { getMyInstitutions } from "@lc/core/lib/institutions";
import { onboardingUrl, tenantUrl, urlConfig, withSignInSync } from "@lc/core/lib/urls";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account.home");
  return { title: t("title") };
}

/** Someone's account: who they are, their institutions, password and signing out everywhere. */
export default async function AccountPage() {
  const user = await requireUser(() => redirect("/sign-in"));
  const institutions = await getMyInstitutions(user.id);
  const t = await getTranslations("Account.home");
  const tRoles = await getTranslations("Roles");
  const config = urlConfig();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{user.displayName}</h1>
        <p className="text-muted-foreground">{user.email}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t("institutions")}</h2>
          </CardTitle>
          <CardDescription>{t("institutionsHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          {institutions.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noInstitutions")}</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {institutions.map((institution) => (
                <li key={institution.id} className="flex items-center gap-3 py-2">
                  <BuildingIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                  <a
                    href={withSignInSync(tenantUrl(config, institution.slug))}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {institution.name}
                  </a>
                  <span className="ms-auto flex flex-wrap gap-1">
                    {institution.roles.map((role) => (
                      <Badge key={role} variant="secondary">
                        {tRoles(role)}
                      </Badge>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
        <CardFooter>
          <Button asChild variant="outline">
            <a href={withSignInSync(onboardingUrl(config))}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              {t("createInstitution")}
            </a>
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t("security")}</h2>
          </CardTitle>
          <CardDescription>{t("securityHint")}</CardDescription>
        </CardHeader>
        <CardFooter className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/password">
              <KeyRoundIcon data-icon="inline-start" aria-hidden="true" />
              {t("changePassword")}
            </Link>
          </Button>
          <form action="/sign-out" method="post">
            <Button type="submit" variant="outline">
              <LogOutIcon data-icon="inline-start" aria-hidden="true" />
              {t("signOutEverywhere")}
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
