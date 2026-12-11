import type { z } from "zod";
import type { ValidationKey } from "./validation/messages";

/**
 * What a form's Server Action returns to `useActionState`.
 * Messages are translation keys (Forms.* and Validation.*), never raw text, so the browser
 * shows them in the user's language and server errors are never echoed as-is.
 */
export type FormState<Field extends string = string> = {
  status: "idle" | "error" | "success";
  /** A key under `Forms` for a message about the whole form. */
  message?: string;
  fieldErrors?: Partial<Record<Field, ValidationKey[]>>;
  /** What the user typed (never passwords), so the form keeps it after an error. */
  values?: Partial<Record<Field, string>>;
  /**
   * Where to go next with a full page load (see useFullPageRedirect). For destinations that are
   * route handlers or other apps, which a Server Action's redirect() would fetch in the
   * background instead of opening.
   */
  redirectTo?: string;
};

export const initialFormState: FormState = { status: "idle" };

type ParseResult<Schema extends z.ZodType> =
  | { ok: true; data: z.output<Schema> }
  | { ok: false; state: FormState<Extract<keyof z.input<Schema>, string>> };

/**
 * Reads the fields a schema names from FormData and validates them. On failure it returns a
 * ready-to-send FormState with per-field error keys and the safe values to refill.
 */
export function parseForm<Schema extends z.ZodObject>(
  schema: Schema,
  formData: FormData,
  { keepValues = [] as string[] } = {},
): ParseResult<Schema> {
  type Field = Extract<keyof z.input<Schema>, string>;
  const raw: Record<string, unknown> = {};
  for (const key of Object.keys(schema.shape)) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" ? value : undefined;
  }

  const result = schema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Partial<Record<Field, ValidationKey[]>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field !== "string") continue;
    const list = (fieldErrors[field as Field] ??= []);
    const key = issue.message as ValidationKey;
    if (!list.includes(key)) list.push(key);
  }

  const values: Partial<Record<Field, string>> = {};
  for (const key of keepValues) {
    if (typeof raw[key] === "string") values[key as Field] = raw[key] as string;
  }

  return { ok: false, state: { status: "error", fieldErrors, values } };
}
