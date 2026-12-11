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
import { Field, FieldError, FieldGroup, FieldLabel } from "@lc/ui/components/field";
import { Spinner } from "@lc/ui/components/spinner";
import { ComboboxField, type ComboboxOption } from "@lc/core/components/forms/combobox-field";
import { FormMessage } from "@lc/core/components/forms/form-message";
import { SubmitButton } from "@lc/core/components/forms/submit-button";
import { TextField } from "@lc/core/components/forms/text-field";
import { normalizeTimeZone } from "@lc/core/lib/countries";
import { initialFormState } from "@lc/core/lib/forms";
import { SLUG_MAX_LENGTH, slugify } from "@lc/core/lib/slug";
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
  /** ".example.com" when schools get their own subdomain; null on previews. */
  addressSuffix: string | null;
  accountUrl: string;
};

export function OnboardingForm({ name, countries, timeZones, addressSuffix, accountUrl }: Props) {
  const t = useTranslations("Onboarding");
  const tKinds = useTranslations("InstitutionKinds");
  const tValidation = useTranslations("Validation");
  const [state, action] = useActionState(createInstitution, initialFormState);

  // The address follows the name until the owner edits it themselves.
  const [slug, setSlug] = useState(state.values?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(state.values?.slug));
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
    : state.fieldErrors?.slug;
  const kindErrors = state.fieldErrors?.kind;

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
              errors={state.fieldErrors?.name}
              onChange={(event) => {
                if (!slugEdited) setSlug(slugify(event.target.value));
              }}
            />
            <Field data-invalid={kindErrors?.length ? true : undefined}>
              <FieldLabel htmlFor="kind">{t("fields.kind")}</FieldLabel>
              <Select name="kind" defaultValue={state.values?.kind ?? "school"} required>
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
              errors={state.fieldErrors?.countryCode}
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
              errors={state.fieldErrors?.timezone}
              required
            />
            <TextField
              name="slug"
              label={t("fields.slug")}
              description={
                addressSuffix
                  ? t("fields.slugHint", { address: `${slug || "your-school"}${addressSuffix}` })
                  : t("fields.slugHintPreview")
              }
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              maxLength={SLUG_MAX_LENGTH}
              value={slug}
              errors={slugErrors}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(event.target.value.toLowerCase());
              }}
            />
            <p className="-mt-4 flex items-center gap-2 text-sm" role="status" aria-live="polite">
              {checking ? (
                <>
                  <Spinner aria-hidden="true" />
                  {t("slugStatus.checking")}
                </>
              ) : current?.status === "available" ? (
                <>
                  <CircleCheckIcon className="size-4 text-emerald-600" aria-hidden="true" />
                  {t("slugStatus.available")}
                </>
              ) : null}
            </p>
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
