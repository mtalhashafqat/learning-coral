"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { Button } from "@lc/ui/components/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@lc/ui/components/command";
import { Field, FieldDescription, FieldError, FieldLabel } from "@lc/ui/components/field";
import { Popover, PopoverContent, PopoverTrigger } from "@lc/ui/components/popover";
import { cn } from "@lc/ui/lib/utils";
import type { ValidationKey } from "../../lib/validation/messages";

export type ComboboxOption = { value: string; label: string };

type ComboboxFieldProps = {
  name: string;
  label: string;
  options: ComboboxOption[];
  defaultValue?: string;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  description?: string;
  errors?: ValidationKey[];
  required?: boolean;
  onValueChange?: (value: string) => void;
};

/**
 * A searchable list (shadcn/ui combobox) that submits like a normal form field, for long lists
 * such as countries and time zones. Same label, hint and error wiring as TextField.
 */
export function ComboboxField({
  name,
  label,
  options,
  defaultValue = "",
  placeholder,
  searchPlaceholder,
  emptyText,
  description,
  errors,
  required,
  onValueChange,
}: ComboboxFieldProps) {
  const t = useTranslations("Validation");
  const id = useId();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(defaultValue);
  const selected = options.find((option) => option.value === value);
  const invalid = Boolean(errors?.length);
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const describedBy =
    [description ? descriptionId : null, invalid ? errorId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <Field data-invalid={invalid || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input type="hidden" name={name} value={value} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-required={required || undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className="w-full justify-between font-normal"
          >
            <span className={cn("truncate", !selected && "text-muted-foreground")}>
              {selected?.label ?? placeholder}
            </span>
            <ChevronsUpDownIcon className="opacity-50" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={`${option.label} ${option.value}`}
                    onSelect={() => {
                      setValue(option.value);
                      onValueChange?.(option.value);
                      setOpen(false);
                    }}
                  >
                    {option.label}
                    <CheckIcon
                      className={cn(
                        "ms-auto",
                        option.value === value ? "opacity-100" : "opacity-0",
                      )}
                      aria-hidden="true"
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
      <FieldError id={errorId} errors={errors?.map((key) => ({ message: t(key) }))} />
    </Field>
  );
}
