"use client";

import { useActionState, useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { useTranslations } from "next-intl";
import { CircleCheckIcon } from "lucide-react";
import { Button } from "@lc/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@lc/ui/components/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@lc/ui/components/select";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@lc/ui/components/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@lc/ui/components/input-group";
import { Spinner } from "@lc/ui/components/spinner";
import { ComboboxField, type ComboboxOption } from "@lc/core/components/forms/combobox-field";
import { FormMessage } from "@lc/core/components/forms/form-message";
import { useFieldErrors } from "@lc/core/components/forms/use-field-errors";
import { SubmitButton } from "@lc/core/components/forms/submit-button";
import { TextField } from "@lc/core/components/forms/text-field";
import { normalizeTimeZone } from "@lc/core/lib/countries";
import { initialFormState } from "@lc/core/lib/forms";
import { normalizeSlugInput, slugify } from "@lc/core/lib/slug";
import { Constants } from "@lc/core/lib/supabase/database.types";
import { checkSlug, createInstitution, type SlugCheck } from "./actions";

const KINDS = Constants.public.Enums.institution_kind;
const CHECK_DELAY_MS = 400;

const subscribeNever = () => () => {};
const browserTimeZone = () => normalizeTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
const noTimeZone = () => "";

type Props = {
  name: string;
  countries: ComboboxOption[];
  timeZones: ComboboxOption[];
  /** ".learningcoral.com": institutions live at <slug> plus this. */
  addressSuffix: string;
  accountUrl: string;
};

export function OnboardingForm({ name, countries, timeZones, addressSuffix, accountUrl }: Props) {
  const t = useTranslations("Onboarding");
  const tKinds = useTranslations("InstitutionKinds");
  const tValidation = useTranslations("Validation");
  const [state, action] = useActionState(createInstitution, initialFormState);
  const { errorsFor, markEdited } = useFieldErrors(state);

  // The address follows the name until the owner edits it themselves.
  const [slug, setSlug] = useState(state.values?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(state.values?.slug));
  const [trimmed, setTrimmed] = useState(false);
  const [check, setCheck] = useState<SlugCheck | null>(null);
  const [checking, startCheck] = useTransition();

  useEffect(() => {
    if (!slug) return;
    const timer = setTimeout(() => {
      startCheck(async () => {
        const result = await checkSlug(slug);
        // Ignore answers for an address the owner has already changed.
        setCheck((current) => (result.slug === slug ? result : current));
      });
    }, CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [slug]);

  // The browser knows the owner's time zone; the server render can't, so fill it in after.
  const detectedZone = useSyncExternalStore(subscribeNever, browserTimeZone, noTimeZone);
  const defaultZone =
    state.values?.timezone ||
    (timeZones.some((zone) => zone.value === detectedZone) ? detectedZone : "");

  const current = check?.slug === slug ? check : null;
  // The live check is newer than the last submit, so it wins.
  const slugErrors = current
    ? current.status === "unavailable" && current.reason
      ? [current.reason]
      : undefined
    : errorsFor("slug");
  const kindErrors = errorsFor("kind");

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{t("title", { name })}</h1>
        </CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <form action={action} noValidate>
        <CardContent>
          <FieldGroup>
            <FormMessage state={state} />
            <TextField
              name="name"
              label={t("fields.name")}
              description={t("fields.nameHint")}
              autoComplete="organization"
              required
              maxLength={200}
              defaultValue={state.values?.name}
              errors={errorsFor("name")}
              onChange={(event) => {
                markEdited("name");
                if (!slugEdited) {
                  setSlug(slugify(event.target.value));
                  markEdited("slug");
                }
              }}
            />
            <Field data-invalid={kindErrors?.length ? true : undefined}>
              <FieldLabel htmlFor="kind">{t("fields.kind")}</FieldLabel>
              <Select
                name="kind"
                defaultValue={state.values?.kind ?? "school"}
                required
                onValueChange={() => markEdited("kind")}
              >
                <SelectTrigger
                  id="kind"
                  className="w-full"
                  aria-invalid={kindErrors?.length ? true : undefined}
                  aria-describedby={kindErrors?.length ? "kind-error" : undefined}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {KINDS.map((kind) => (
                    <SelectItem key={kind} value={kind}>
                      {tKinds(kind)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError
                id="kind-error"
                errors={kindErrors?.map((key) => ({ message: tValidation(key) }))}
              />
            </Field>
            <ComboboxField
              name="countryCode"
              label={t("fields.country")}
              options={countries}
              defaultValue={state.values?.countryCode}
              placeholder={t("fields.countryPlaceholder")}
              searchPlaceholder={t("fields.search")}
              emptyText={t("fields.noMatch")}
              errors={errorsFor("countryCode")}
              onValueChange={() => markEdited("countryCode")}
              required
            />
            <ComboboxField
              // Remount once the browser's zone is known, so it becomes the default.
              key={defaultZone}
              name="timezone"
              label={t("fields.timezone")}
              description={t("fields.timezoneHint")}
              options={timeZones}
              defaultValue={defaultZone}
              placeholder={t("fields.timezonePlaceholder")}
              searchPlaceholder={t("fields.search")}
              emptyText={t("fields.noMatch")}
              errors={errorsFor("timezone")}
              onValueChange={() => markEdited("timezone")}
              required
            />
            <Field data-invalid={slugErrors?.length ? true : undefined}>
              <FieldLabel htmlFor="slug">{t("fields.slug")}</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="slug"
                  name="slug"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  maxLength={255}
                  placeholder={t("fields.slugPlaceholder")}
                  value={slug}
                  aria-invalid={slugErrors?.length ? true : undefined}
                  aria-describedby={`slug-hint slug-status${slugErrors?.length ? " slug-error" : ""}`}
                  onChange={(event) => {
                    const cleaned = normalizeSlugInput(event.target.value);
                    setSlugEdited(true);
                    markEdited("slug");
                    setTrimmed(cleaned.trimmed);
                    setSlug(cleaned.slug);
                  }}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText dir="ltr">{addressSuffix}</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription id="slug-hint">{t("fields.slugHint")}</FieldDescription>
              <FieldError
                id="slug-error"
                errors={slugErrors?.map((key) => ({ message: tValidation(key) }))}
              />
              <p
                id="slug-status"
                className="flex flex-col gap-1 text-sm"
                role="status"
                aria-live="polite"
              >
                {trimmed && slug ? (
                  <span className="text-muted-foreground">{t("slugStatus.trimmed", { slug })}</span>
                ) : null}
                {checking ? (
                  <span className="flex items-center gap-2">
                    <Spinner aria-hidden="true" />
                    {t("slugStatus.checking")}
                  </span>
                ) : current?.status === "available" ? (
                  <span className="flex items-center gap-2">
                    <CircleCheckIcon className="size-4 text-emerald-600" aria-hidden="true" />
                    {t("slugStatus.available", { address: `${slug}${addressSuffix}` })}
                  </span>
                ) : null}
              </p>
            </Field>
            <p className="text-sm text-muted-foreground">{t("permanent")}</p>
          </FieldGroup>
        </CardContent>
        <CardFooter className="mt-6 flex flex-col items-stretch gap-3">
          <SubmitButton>{t("submit")}</SubmitButton>
          <Button asChild variant="ghost">
            <a href={accountUrl}>{t("cancel")}</a>
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
