"use client";

import { useActionState, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { FieldGroup } from "@lc/ui/components/field";
import { FormMessage } from "@lc/core/components/forms/form-message";
import { SubmitButton } from "@lc/core/components/forms/submit-button";
import { TextField } from "@lc/core/components/forms/text-field";
import { type FormState, initialFormState } from "@lc/core/lib/forms";
import { resendConfirmation } from "@/app/(auth)/actions";

/** Supabase sends at most one email per address a minute; the button waits as long. */
const COOLDOWN_SECONDS = 60;

/**
 * "Resend email" for sign-up confirmation. With a known email (just signed up, or typed into
 * sign-in) it's a single button; otherwise it asks for the email first.
 */
export function ResendConfirmation({
  email,
  variant = "outline",
}: {
  email?: string | null;
  variant?: "default" | "outline";
}) {
  const t = useTranslations("Auth.resend");
  const tAuth = useTranslations("Auth.fields");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [state, action] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await resendConfirmation(prev, formData);
    if (result.status === "success") setSecondsLeft(COOLDOWN_SECONDS);
    return result;
  }, initialFormState);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const knownEmail = email ?? (state.status === "success" ? state.values?.email : undefined);

  return (
    <form action={action} noValidate className="flex flex-col gap-3">
      <FieldGroup className={knownEmail && state.status === "idle" ? "hidden" : undefined}>
        <FormMessage state={state} />
        {knownEmail ? (
          <input type="hidden" name="email" value={knownEmail} />
        ) : (
          <TextField
            name="email"
            type="email"
            label={tAuth("email")}
            autoComplete="email"
            required
            defaultValue={state.values?.email}
            errors={state.fieldErrors?.email}
          />
        )}
      </FieldGroup>
      <SubmitButton variant={variant} disabled={secondsLeft > 0}>
        {secondsLeft > 0 ? t("wait", { seconds: secondsLeft }) : t("submit")}
      </SubmitButton>
    </form>
  );
}
