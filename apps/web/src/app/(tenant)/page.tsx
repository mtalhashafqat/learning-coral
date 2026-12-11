import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CircleCheckIcon } from "lucide-react";
import { Alert, AlertDescription } from "@lc/ui/components/alert";
import { Badge } from "@lc/ui/components/badge";
import { Button } from "@lc/ui/components/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@lc/ui/components/card";
import { requireUser } from "@lc/core/lib/auth/session";
import { getMyInstitutions } from "@lc/core/lib/institutions";
import { idUrl, urlConfig } from "@lc/core/lib/urls";
import { getTenantSlug } from "@/lib/tenant-context";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  // Reading the session first makes this request-time, before any environment is read.
  const user = await requireUser(() => redirect(idUrl(urlConfig(), "/continue")));
  const config = urlConfig();
  const tenant = await getTenantSlug();
  if (!tenant) redirect(idUrl(config, "/continue"));

  const t = await getTranslations("Home");
  const tRoles = await getTranslations("Roles");
  const tKinds = await getTranslations("InstitutionKinds");
  // Row-level security returns only institutions this person belongs to, so "doesn't exist"
  // and "not yours" look the same: nobody can probe which schools exist.
  const institution = (await getMyInstitutions(user.id)).find((i) => i.slug === tenant);

  if (!institution) {
    return (
      <Card className="mx-auto w-full max-w-lg">
        <CardHeader>
          <CardTitle>
            <h1>{t("noAccess.title")}</h1>
          </CardTitle>
          <CardDescription>{t("noAccess.body")}</CardDescription>
          <CardDescription>{t("noAccess.signedInAs", { email: user.email })}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild variant="outline">
            <a href={idUrl(config)}>{t("noAccess.account")}</a>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  const { joined, created } = await searchParams;
  return (
    <div className="flex flex-col gap-6">
      {joined || created ? (
        <Alert>
          <CircleCheckIcon aria-hidden="true" />
          <AlertDescription>
            {created
              ? t("created", { name: institution.name })
              : t("joined", { name: institution.name })}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">{tKinds(institution.kind)}</p>
        <h1 className="text-2xl font-semibold">{institution.name}</h1>
        <p className="text-muted-foreground">{t("welcome", { name: user.displayName })}</p>
        <ul className="flex flex-wrap gap-1.5" aria-label={t("yourRoles")}>
          {institution.roles.map((role) => (
            <li key={role}>
              <Badge>{tRoles(role)}</Badge>
            </li>
          ))}
        </ul>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t("gettingStarted.title")}</h2>
          </CardTitle>
          <CardDescription>{t("gettingStarted.body")}</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
