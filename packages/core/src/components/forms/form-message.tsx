"use client";

import { useTranslations } from "next-intl";
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { Alert, AlertDescription } from "@lc/ui/components/alert";
import type { FormState } from "../../lib/forms";
import type { Messages } from "next-intl";

type FormMessageKey = keyof Messages["Forms"];

/** The message about a whole form (not one field), announced to screen readers. */
export function FormMessage({ state }: { state: FormState }) {
  const t = useTranslations("Forms");
  if (!state.message || state.status === "idle") return null;
  const isError = state.status === "error";
  return (
    <Alert variant={isError ? "destructive" : "default"} aria-live="polite">
      {isError ? <CircleAlertIcon aria-hidden="true" /> : <CircleCheckIcon aria-hidden="true" />}
      <AlertDescription>{t(state.message as FormMessageKey)}</AlertDescription>
    </Alert>
  );
}
