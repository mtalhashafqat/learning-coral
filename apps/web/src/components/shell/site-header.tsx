import { Suspense } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@lc/ui/components/button";
import { Skeleton } from "@lc/ui/components/skeleton";
import { getCurrentUser } from "@/lib/auth/session";
import { Logo } from "./logo";
import { MainNav } from "./main-nav";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-4 px-4">
        <Logo />
        <Suspense fallback={null}>
          <SignedInNav />
        </Suspense>
        <div className="ms-auto flex items-center gap-1">
          <ThemeToggle />
          <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
            <AccountArea />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function SignedInNav() {
  const user = await getCurrentUser();
  return user ? <MainNav /> : null;
}

async function AccountArea() {
  const user = await getCurrentUser();
  if (user) return <UserMenu displayName={user.displayName} email={user.email} />;
  const t = await getTranslations("Auth");
  return (
    <Button asChild size="sm">
      <Link href="/sign-in">{t("signIn.submit")}</Link>
    </Button>
  );
}
