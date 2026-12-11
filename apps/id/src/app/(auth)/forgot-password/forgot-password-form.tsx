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
import { requestPasswordReset } from "../actions";

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  const [state, action] = useActionState(requestPasswordReset, initialFormState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{t("forgotPassword.title")}</h1>
        </CardTitle>
        <CardDescription>{t("forgotPassword.description")}</CardDescription>
      </CardHeader>
      <form action={action} noValidate>
        <CardContent>
          <FieldGroup>
            <FormMessage state={state} />
            <TextField
              name="email"
              type="email"
              label={t("fields.email")}
              autoComplete="email"
              required
              defaultValue={state.values?.email}
              errors={state.fieldErrors?.email}
            />
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-6 flex flex-col items-stretch gap-3">
          <SubmitButton>{t("forgotPassword.submit")}</SubmitButton>
          <p className="text-center text-sm">
            <Link href="/sign-in" className="underline underline-offset-4">
              {t("forgotPassword.back")}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
