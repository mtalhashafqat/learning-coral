"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@lc/ui/components/button";
import { Spinner } from "@lc/ui/components/spinner";

/** A form's submit button: disabled with a spinner while the Server Action runs. */
export function SubmitButton({
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "type">) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} aria-disabled={pending} {...props}>
      {pending ? <Spinner data-icon="inline-start" aria-hidden="true" /> : null}
      {children}
    </Button>
  );
}
