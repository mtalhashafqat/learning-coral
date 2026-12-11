"use client";

import { useEffect } from "react";
import type { FormState } from "../../lib/forms";

/** Opens `state.redirectTo` with a real navigation once a form's action succeeds. */
export function useFullPageRedirect(state: FormState) {
  useEffect(() => {
    if (state.status === "success" && state.redirectTo) window.location.assign(state.redirectTo);
  }, [state]);
}
