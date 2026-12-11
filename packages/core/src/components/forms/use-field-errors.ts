"use client";

import { useState } from "react";
import type { FormState } from "../../lib/forms";
import type { ValidationKey } from "../../lib/validation/messages";

/**
 * A field's errors from the last submit, hidden again as soon as the person changes that field,
 * so a fixed field doesn't keep shouting until the next submit.
 */
export function useFieldErrors<Field extends string>(state: FormState<Field>) {
  const [edited, setEdited] = useState<{ state: FormState<Field>; fields: ReadonlySet<Field> }>({
    state,
    fields: new Set(),
  });
  // A new submit result starts with every error visible again.
  const fields = edited.state === state ? edited.fields : new Set<Field>();

  return {
    errorsFor: (field: Field): ValidationKey[] | undefined =>
      fields.has(field) ? undefined : state.fieldErrors?.[field],
    markEdited: (field: Field) => {
      if (fields.has(field)) return;
      setEdited((prev) => {
        const base = prev.state === state ? prev.fields : new Set<Field>();
        return { state, fields: new Set([...base, field]) };
      });
    },
  };
}
