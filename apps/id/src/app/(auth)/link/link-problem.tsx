"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { LinkIcon } from "lucide-react";
import { Button } from "@lc/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@lc/ui/components/card";
import { isLinkProblem, linkFlow, linkProblem } from "@/lib/auth-errors";
import { ResendConfirmation } from "@/components/resend-confirmation";

const subscribeNever = () => () => {};
const readHash = () => window.location.hash;
const noHash = () => "";

/**
 * Explains why an email link didn't work and offers a new one. The reason comes from our own
 * redirect (?problem=) or from Supabase, which sometimes puts it after # (#error_code=...).
 */
export function LinkProblemCard() {
  const t = useTranslations("Auth.link");
  const params = useSearchParams();
  const hash = useSyncExternalStore(subscribeNever, readHash, noHash);
  const flow = linkFlow(params.get("flow"));

  const fromQuery = params.get("problem");
  const fromHash = new URLSearchParams(hash.replace(/^#/, "")).get("error_code");
  const problem = isLinkProblem(fromQuery) ? fromQuery : linkProblem(fromHash);

  return (
    <Card>
      <CardHeader>
        <LinkIcon className="mb-2 size-6 text-muted-foreground" aria-hidden="true" />
        <CardTitle>
          <h1>{t(`reasons.${problem}.title`)}</h1>
        </CardTitle>
        <CardDescription>{t(`reasons.${problem}.body`)}</CardDescription>
      </CardHeader>
      {problem === "accountUnavailable" ? null : (
        <CardContent>
          {flow === "signup" ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">{t("newSignupLink")}</p>
              <ResendConfirmation variant="default" />
            </div>
          ) : (
            <Button asChild className="w-full">
              <Link href="/forgot-password">{t("newResetLink")}</Link>
            </Button>
          )}
        </CardContent>
      )}
      <CardFooter className="mt-2">
        <Link href="/sign-in" className="text-sm underline underline-offset-4">
          {t("back")}
        </Link>
      </CardFooter>
    </Card>
  );
}
