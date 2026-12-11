"use client";

import { type FormEvent, startTransition, useActionState, useEffect } from "react";
import type { FormState } from "../../lib/forms";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

/**
 * For forms whose action answers with `redirectTo` (a page that must open with a real
 * navigation, often in another app). Until the next page has loaded:
 * - the form keeps what the person typed (React would otherwise reset it when the action ends),
 * - `busy` stays true, so the form can stay disabled and nobody submits twice.
 * Without JavaScript the form still posts through `action`.
 */
export function useRedirectingForm(action: Action, initialState: FormState) {
  const [state, dispatch, pending] = useActionState(action, initialState);
  const redirectTo = state.status === "success" ? state.redirectTo : undefined;

  useEffect(() => {
    if (redirectTo) window.location.assign(redirectTo);
  }, [redirectTo]);

  const busy = pending || Boolean(redirectTo);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Dispatching ourselves (instead of letting React run the form action) keeps the fields.
    event.preventDefault();
    if (busy) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(formData));
  }

  return { state, busy, formProps: { action: dispatch, onSubmit } };
}
