"use client";

import { useSyncExternalStore } from "react";

import { DEFAULT_PALETTE, isPalette, PALETTE_STORAGE_KEY, type Palette } from "@lc/ui/lib/palette";

const listeners = new Set<() => void>();

function read(): Palette {
  try {
    const stored = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    return isPalette(stored) ? stored : DEFAULT_PALETTE;
  } catch {
    // Storage can be blocked (private mode, strict settings): fall back to the default.
    return DEFAULT_PALETTE;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Keep other open tabs in step.
  const onStorage = (event: StorageEvent) => {
    if (event.key === PALETTE_STORAGE_KEY) {
      document.documentElement.dataset.palette = read();
      onChange();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Sets the palette on <html> and remembers it in this browser. */
export function setPalette(palette: Palette) {
  document.documentElement.dataset.palette = palette;
  try {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  } catch {
    // Not stored; the choice still applies until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

/** The current palette and a setter. Renders the default on the server. */
export function usePalette() {
  const palette = useSyncExternalStore(subscribe, read, () => DEFAULT_PALETTE);
  return { palette, setPalette };
}
