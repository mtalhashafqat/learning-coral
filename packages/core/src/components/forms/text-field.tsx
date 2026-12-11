"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Field, FieldDescription, FieldError, FieldLabel } from "@lc/ui/components/field";
import { Input } from "@lc/ui/components/input";
import type { ValidationKey } from "../../lib/validation/messages";

type TextFieldProps = Omit<React.ComponentProps<typeof Input>, "id" | "name"> & {
  name: string;
  label: string;
  description?: string;
  /** Translation keys from the Server Action's FormState. */
  errors?: ValidationKey[];
};

/**
 * One labelled input with its hint and errors, wired up for screen readers: the label is
 * linked, errors are announced and referenced by aria-describedby, and aria-invalid is set.
 * Every form uses this instead of hand-building fields.
 */
export function TextField({ name, label, description, errors, ...inputProps }: TextFieldProps) {
  const t = useTranslations("Validation");
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const invalid = Boolean(errors?.length);
  const describedBy =
    [description ? descriptionId : null, invalid ? errorId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <Field data-invalid={invalid || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        name={name}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
      <FieldError id={errorId} errors={errors?.map((key) => ({ message: t(key) }))} />
    </Field>
  );
}
