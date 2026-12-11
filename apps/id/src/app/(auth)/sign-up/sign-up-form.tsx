"use client";

import { useActionState } from "react";
import Link from "next/link";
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
import { initialFormState } from "@lc/core/lib/forms";
import { PASSWORD_MIN_LENGTH } from "@lc/core/lib/validation/auth";
import { signUp } from "../actions";

export function SignUpForm() {
  const t = useTranslations("Auth");
  const [state, action] = useActionState(signUp, initialFormState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{t("signUp.title")}</h1>
        </CardTitle>
        <CardDescription>{t("signUp.description")}</CardDescription>
      </CardHeader>
      <form action={action} noValidate>
        <CardContent>
          <FieldGroup>
            <FormMessage state={state} />
            <TextField
              name="displayName"
              label={t("fields.displayName")}
              autoComplete="name"
              required
              maxLength={100}
              defaultValue={state.values?.displayName}
              errors={state.fieldErrors?.displayName}
            />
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
              description={t("fields.passwordHint", { min: PASSWORD_MIN_LENGTH })}
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN_LENGTH}
              errors={state.fieldErrors?.password}
            />
            <p className="text-sm text-muted-foreground">
              {t.rich("signUp.privacy", {
                link: (chunks) => (
                  <Link href="/cookies" className="underline underline-offset-4">
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-6 flex flex-col items-stretch gap-3">
          <SubmitButton>{t("signUp.submit")}</SubmitButton>
          <p className="text-center text-sm">
            <Link href="/sign-in" className="underline underline-offset-4">
              {t("signUp.haveAccount")}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
