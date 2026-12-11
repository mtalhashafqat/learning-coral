"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@lc/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@lc/ui/components/dropdown-menu";
import { usePalette } from "@lc/ui/hooks/use-palette";
import { isPalette } from "@lc/ui/lib/palette";

/**
 * Appearance: light, dark or follow the device, plus the colour palette (Coral or Zinc).
 * Both choices are stored in the browser only (localStorage).
 */
export function ThemeToggle() {
  const t = useTranslations("Theme");
  const { theme, setTheme } = useTheme();
  const { palette, setPalette } = usePalette();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("label")}>
          <SunIcon className="dark:hidden" aria-hidden="true" />
          <MoonIcon className="hidden dark:block" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("mode")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
            <DropdownMenuRadioItem value="light">
              <SunIcon aria-hidden="true" />
              {t("light")}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">
              <MoonIcon aria-hidden="true" />
              {t("dark")}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system">
              <MonitorIcon aria-hidden="true" />
              {t("system")}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("palette")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={palette}
            onValueChange={(value) => {
              if (isPalette(value)) setPalette(value);
            }}
          >
            <DropdownMenuRadioItem value="coral">
              {/* Swatches preview each palette, so they use its fixed colours rather than tokens. */}
              <span aria-hidden="true" className="size-3 rounded-full bg-[#f2573c]" />
              {t("coral")}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="zinc">
              <span
                aria-hidden="true"
                className="size-3 rounded-full bg-[#0f0f12] ring-1 ring-foreground/20 dark:bg-[#f4f4f6]"
              />
              {t("zinc")}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
