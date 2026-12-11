import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { FormState } from "../../lib/forms";
import { useFieldErrors } from "./use-field-errors";

describe("useFieldErrors", () => {
  it("hides a field's errors once it's edited, until the next submit", () => {
    const first: FormState<"name" | "slug"> = {
      status: "error",
      fieldErrors: { name: ["nameTooShort"], slug: ["slugTooShort"] },
    };
    const { result, rerender } = renderHook(({ state }) => useFieldErrors(state), {
      initialProps: { state: first },
    });
    expect(result.current.errorsFor("name")).toEqual(["nameTooShort"]);

    act(() => {
      result.current.markEdited("name");
      result.current.markEdited("slug");
    });
    expect(result.current.errorsFor("name")).toBeUndefined();
    expect(result.current.errorsFor("slug")).toBeUndefined();

    const second: FormState<"name" | "slug"> = {
      status: "error",
      fieldErrors: { name: ["nameTooShort"] },
    };
    rerender({ state: second });
    expect(result.current.errorsFor("name")).toEqual(["nameTooShort"]);
  });
});
