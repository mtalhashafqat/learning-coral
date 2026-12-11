"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@lc/ui/components/card";
import { FieldGroup } from "@lc/ui/components/field";
import { FormMessage } from "@lc/core/components/forms/form-message";
import { SubmitButton } from "@lc/core/components/forms/submit-button";
import { TextField } from "@lc/core/components/forms/text-field";
import { useFullPageRedirect } from "@lc/core/components/forms/use-full-page-redirect";
import { initialFormState } from "@lc/core/lib/forms";
import { signIn } from "../actions";
import { ResendConfirmation } from "@/components/resend-confirmation";

export function SignInForm() {
  const t = useTranslations("Auth");
  const params = useSearchParams();
  const [state, action] = useActionState(signIn, initialFormState);
  useFullPageRedirect(state);
  // Back from a confirmation link: the email is confirmed, now sign in once.
  const confirmed = params.get("confirmed") === "1";

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{t("signIn.title")}</h1>
        </CardTitle>
        <CardDescription>{t("signIn.description")}</CardDescription>
      </CardHeader>
      <form action={action} noValidate>
        <CardContent>
          <FieldGroup>
            {confirmed && state.status === "idle" ? (
              <FormMessage state={{ status: "success", message: "emailConfirmed" }} />
            ) : (
              <FormMessage state={state} />
            )}
            <input type="hidden" name="next" value={params.get("next") ?? ""} />
            <TextField
              name="email"
              type="email"
              label={t("fields.email")}
              autoComplete="email"
              required
              defaultValue={state.values?.email}
              errors={state.fieldErrors?.email}
            />
            <TextField
              name="password"
              type="password"
              label={t("fields.password")}
              autoComplete="current-password"
              required
              errors={state.fieldErrors?.password}
            />
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-6 flex flex-col items-stretch gap-3">
          <SubmitButton>{t("signIn.submit")}</SubmitButton>
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <Link href="/forgot-password" className="underline underline-offset-4">
              {t("signIn.forgotPassword")}
            </Link>
            <Link href="/sign-up" className="underline underline-offset-4">
              {t("signIn.noAccount")}
            </Link>
          </div>
        </CardFooter>
      </form>
      {state.message === "emailNotConfirmed" && state.values?.email ? (
        // A separate form (forms can't nest): send the confirmation link again.
        <CardContent className="flex flex-col gap-3 border-t pt-6">
          <p className="text-sm text-muted-foreground">{t("checkEmail.notArrived")}</p>
          <ResendConfirmation email={state.values.email} />
        </CardContent>
      ) : null}
    </Card>
  );
}
