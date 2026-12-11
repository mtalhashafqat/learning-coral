"use client";

import { useTranslations } from "next-intl";
import { BuildingIcon, CheckIcon, ChevronsUpDownIcon, PlusIcon } from "lucide-react";
import { Button } from "@lc/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@lc/ui/components/dropdown-menu";

export type SwitcherInstitution = { id: string; name: string; url: string; current: boolean };

/** Moves between the institutions someone belongs to, or starts a new one. */
export function OrgSwitcher({
  institutions,
  createUrl,
}: {
  institutions: SwitcherInstitution[];
  createUrl: string;
}) {
  const t = useTranslations("OrgSwitcher");
  const current = institutions.find((institution) => institution.current);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* Shrinks (the name is truncated) so the header never overflows on narrow screens. */}
        <Button variant="ghost" className="max-w-full min-w-0 sm:max-w-64" aria-label={t("open")}>
          <BuildingIcon data-icon="inline-start" aria-hidden="true" />
          <span className="truncate">{current?.name ?? t("choose")}</span>
          <ChevronsUpDownIcon data-icon="inline-end" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel>{t("label")}</DropdownMenuLabel>
        {institutions.map((institution) => (
          <DropdownMenuItem key={institution.id} asChild>
            <a href={institution.url} aria-current={institution.current ? "page" : undefined}>
              <span className="truncate">{institution.name}</span>
              {institution.current ? <CheckIcon className="ms-auto" aria-hidden="true" /> : null}
            </a>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href={createUrl}>
            <PlusIcon aria-hidden="true" />
            {t("create")}
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
