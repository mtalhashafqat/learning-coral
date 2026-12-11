import { Suspense } from "react";
import { Skeleton } from "@lc/ui/components/skeleton";
import { ThemeToggle } from "@lc/core/components/shell/theme-toggle";
import { getCurrentUser } from "@lc/core/lib/auth/session";
import { getMyInstitutions } from "@lc/core/lib/institutions";
import { idUrl, onboardingUrl, tenantUrl, urlConfig } from "@lc/core/lib/urls";
import { getTenantSlug } from "@/lib/tenant-context";
import { MainNav } from "./main-nav";
import { OrgSwitcher } from "./org-switcher";
import { UserMenu } from "./user-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4">
        {/* Only the switcher shrinks; the navigation and the buttons keep their size. */}
        <div className="flex min-w-0 shrink">
          <Suspense fallback={<Skeleton className="h-8 w-40" />}>
            <Switcher />
          </Suspense>
        </div>
        <div className="shrink-0">
          <MainNav />
        </div>
        <div className="ms-auto flex shrink-0 items-center gap-1">
          <ThemeToggle />
          <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
            <AccountArea />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function Switcher() {
  const user = await getCurrentUser();
  if (!user) return null;
  const [institutions, tenant] = await Promise.all([getMyInstitutions(user.id), getTenantSlug()]);
  const config = urlConfig();
  return (
    <OrgSwitcher
      createUrl={onboardingUrl(config)}
      institutions={institutions.map((institution) => ({
        id: institution.id,
        name: institution.name,
        url: tenantUrl(config, institution.slug),
        current: institution.slug === tenant,
      }))}
    />
  );
}

async function AccountArea() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <UserMenu displayName={user.displayName} email={user.email} accountUrl={idUrl(urlConfig())} />
  );
}
