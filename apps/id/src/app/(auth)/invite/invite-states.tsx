"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { MailOpenIcon } from "lucide-react";
import { Button } from "@lc/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@lc/ui/components/card";
import { FormMessage } from "@lc/core/components/forms/form-message";
import { SubmitButton } from "@lc/core/components/forms/submit-button";
import { type AcceptInviteState, acceptInvite } from "./actions";

function InviteCard({
  description,
  children,
}: {
  description: React.ReactNode;
  children?: React.ReactNode;
}) {
  const t = useTranslations("Invite");
  return (
    <Card>
      <CardHeader>
        <MailOpenIcon className="mb-2 size-6 text-muted-foreground" aria-hidden="true" />
        <CardTitle>
          <h1>{t("title")}</h1>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children}
    </Card>
  );
}

export function InviteMissing() {
  const t = useTranslations("Invite");
  return <InviteCard description={t("missing")} />;
}

export function InviteNeedsAccount() {
  const t = useTranslations("Invite");
  return (
    <InviteCard description={t("needsAccount")}>
      <CardFooter className="flex flex-col items-stretch gap-2 sm:flex-row">
        <Button asChild className="flex-1">
          <Link href="/sign-in?next=/invite">{t("signIn")}</Link>
        </Button>
        <Button asChild variant="outline" className="flex-1">
          <Link href="/sign-up">{t("signUp")}</Link>
        </Button>
      </CardFooter>
    </InviteCard>
  );
}

const initialState: AcceptInviteState = { status: "idle" };

export function AcceptInvite({ email }: { email: string }) {
  const t = useTranslations("Invite");
  const [state, action] = useActionState(acceptInvite, initialState);

  return (
    <InviteCard description={t("signedInAs", { email })}>
      <form action={action}>
        <CardContent>
          <FormMessage state={state} />
        </CardContent>
        <CardFooter className="mt-4">
          <SubmitButton className="w-full">{t("accept")}</SubmitButton>
        </CardFooter>
      </form>
    </InviteCard>
  );
}
