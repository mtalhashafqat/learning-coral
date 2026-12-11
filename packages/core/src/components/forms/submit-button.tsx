"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@lc/ui/components/button";
import { Spinner } from "@lc/ui/components/spinner";

/**
 * A form's submit button: disabled with a spinner while the Server Action runs. Pass `pending`
 * when the form tracks that itself (see useRedirectingForm).
 */
export function SubmitButton({
  children,
  pending: pendingProp,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "type"> & { pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending} aria-disabled={pending} {...props}>
      {pending ? <Spinner data-icon="inline-start" aria-hidden="true" /> : null}
      {children}
    </Button>
  );
}
