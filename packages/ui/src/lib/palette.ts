/** The two colour palettes. Light and dark are chosen separately (next-themes). */
export const PALETTES = ["coral", "zinc"] as const;
export type Palette = (typeof PALETTES)[number];
export const DEFAULT_PALETTE: Palette = "coral";

/** localStorage key. Kept in the browser only: nothing is sent to a server. */
export const PALETTE_STORAGE_KEY = "lc-palette";

export function isPalette(value: unknown): value is Palette {
  return typeof value === "string" && (PALETTES as readonly string[]).includes(value);
}
