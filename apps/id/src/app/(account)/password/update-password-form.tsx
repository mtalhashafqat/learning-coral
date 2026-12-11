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
import { updatePassword } from "@/app/(auth)/actions";
import { initialFormState } from "@lc/core/lib/forms";
import { PASSWORD_MIN_LENGTH } from "@lc/core/lib/validation/auth";

export function UpdatePasswordForm() {
  const t = useTranslations("Account.password");
  const tFields = useTranslations("Auth.fields");
  const [state, action] = useActionState(updatePassword, initialFormState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{t("title")}</h1>
        </CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <form action={action} noValidate>
        <CardContent>
          <FieldGroup>
            <FormMessage state={state} />
            {state.status === "success" ? null : (
              <>
                <TextField
                  name="password"
                  type="password"
                  label={t("newPassword")}
                  description={tFields("passwordHint", { min: PASSWORD_MIN_LENGTH })}
                  autoComplete="new-password"
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  errors={state.fieldErrors?.password}
                />
                <TextField
                  name="confirmPassword"
                  type="password"
                  label={t("confirmPassword")}
                  autoComplete="new-password"
                  required
                  errors={state.fieldErrors?.confirmPassword}
                />
              </>
            )}
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-6 flex flex-col items-stretch gap-3">
          {state.status === "success" ? (
            <Link href="/" className="text-center text-sm underline underline-offset-4">
              {t("done")}
            </Link>
          ) : (
            <SubmitButton>{t("submit")}</SubmitButton>
          )}
        </CardFooter>
      </form>
    </Card>
  );
}
