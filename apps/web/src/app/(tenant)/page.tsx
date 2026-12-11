import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { BuildingIcon, CircleCheckIcon } from "lucide-react";
import { Alert, AlertDescription } from "@lc/ui/components/alert";
import { Badge } from "@lc/ui/components/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@lc/ui/components/card";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/lib/supabase/database.types";
import { TENANT_HEADER } from "@/lib/tenant";

type InstitutionWithRoles = {
  id: string;
  name: string;
  slug: string;
  kind: Enums<"institution_kind">;
  roles: Enums<"member_role">[];
};

async function getMyInstitutions(userId: string): Promise<InstitutionWithRoles[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("memberships")
    .select("role, institution:institutions!inner(id, name, slug, kind)")
    .eq("user_id", userId);
  if (error) throw new Error("Could not load memberships", { cause: error });

  const byId = new Map<string, InstitutionWithRoles>();
  for (const { role, institution } of data) {
    const entry = byId.get(institution.id) ?? { ...institution, roles: [] };
    entry.roles.push(role);
    byId.set(institution.id, entry);
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const t = await getTranslations("Home");
  const tRoles = await getTranslations("Roles");
  const tKinds = await getTranslations("InstitutionKinds");
  const tenant = (await headers()).get(TENANT_HEADER);

  const all = await getMyInstitutions(user.id);
  // On a school's own subdomain, show only that school. Row-level security means people only
  // ever get back institutions they belong to, so "not found" and "no access" look the same.
  const institutions = tenant ? all.filter((i) => i.slug === tenant) : all;
  // Set after accepting an invitation, to confirm which institution they joined.
  const { joined } = await searchParams;
  const joinedInstitution = all.find((i) => i.id === joined);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("welcome", { name: user.displayName })}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </div>

      {joinedInstitution ? (
        <Alert>
          <CircleCheckIcon aria-hidden="true" />
          <AlertDescription>{t("joined", { name: joinedInstitution.name })}</AlertDescription>
        </Alert>
      ) : null}

      {institutions.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{tenant ? t("noAccess.title") : t("empty.title")}</h2>
            </CardTitle>
            <CardDescription>{tenant ? t("noAccess.body") : t("empty.body")}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <section aria-labelledby="institutions-heading" className="flex flex-col gap-3">
          <h2 id="institutions-heading" className="text-lg font-medium">
            {t("institutions")}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {institutions.map((institution) => (
              <li key={institution.id}>
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BuildingIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                      <h3>{institution.name}</h3>
                    </CardTitle>
                    <CardDescription>{tKinds(institution.kind)}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="sr-only">{t("yourRoles")}</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {institution.roles.map((role) => (
                        <li key={role}>
                          <Badge>{tRoles(role)}</Badge>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
