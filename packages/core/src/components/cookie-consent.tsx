"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@lc/ui/components/button";
import { type Consent, parseConsent, serializeConsent } from "../lib/consent";

// A tiny store over document.cookie, so the banner and the footer button stay in sync.
const listeners = new Set<() => void>();
let settingsOpen = false;
let snapshot: { consent: Consent | null; settingsOpen: boolean } | undefined;

function emit() {
  snapshot = undefined;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  snapshot ??= { consent: parseConsent(document.cookie), settingsOpen };
  return snapshot;
}

// On the server (and during hydration) nothing shows, so the HTML matches.
const serverSnapshot = { consent: { version: 0, analytics: false }, settingsOpen: false };
const getServerSnapshot = () => serverSnapshot;

export function useConsent() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot).consent;
}

function saveConsent(analytics: boolean) {
  document.cookie = serializeConsent({ analytics }, window.location.protocol === "https:");
  settingsOpen = false;
  emit();
}

/** Asks for cookie consent until a choice is saved; reopened from the footer. */
export function CookieConsent() {
  const t = useTranslations("CookieConsent");
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (state.consent && !state.settingsOpen) return null;

  return (
    <section
      aria-labelledby="cookie-consent-title"
      className="sticky bottom-0 z-50 border-t bg-background p-4 shadow-lg"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 md:flex-row md:items-center">
        <div className="flex flex-1 flex-col gap-1 text-sm">
          <h2 id="cookie-consent-title" className="font-medium">
            {t("title")}
          </h2>
          <p className="text-muted-foreground">
            {t("body")}{" "}
            <Link href="/cookies" className="underline underline-offset-4 hover:text-foreground">
              {t("learnMore")}
            </Link>
          </p>
        </div>
        {/* Both choices look the same: refusing must be as easy as accepting. */}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => saveConsent(false)}>
            {t("essentialOnly")}
          </Button>
          <Button variant="outline" onClick={() => saveConsent(true)}>
            {t("acceptAll")}
          </Button>
        </div>
      </div>
    </section>
  );
}

/** Footer link that reopens the banner so a choice can be changed at any time. */
export function CookieSettingsButton() {
  const t = useTranslations("CookieConsent");
  return (
    <button
      type="button"
      className="rounded-md hover:text-foreground"
      onClick={() => {
        settingsOpen = true;
        emit();
      }}
    >
      {t("settings")}
    </button>
  );
}
