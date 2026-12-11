import { DEFAULT_PALETTE, PALETTE_STORAGE_KEY, PALETTES } from "@lc/ui/lib/palette";

// Runs before the page paints, so a stored "zinc" choice never flashes coral first.
// The script is a fixed string built only from our own constants (no user input).
const script = `(function(){var p;try{p=localStorage.getItem(${JSON.stringify(
  PALETTE_STORAGE_KEY,
)})}catch(e){}document.documentElement.dataset.palette=${JSON.stringify(
  PALETTES,
)}.indexOf(p)>-1?p:${JSON.stringify(DEFAULT_PALETTE)}})()`;

/**
 * Applies the visitor's colour palette (coral or zinc) to <html>. Render it once, at the top of
 * <body> in each app's root layout; <html> needs suppressHydrationWarning.
 */
export function PaletteScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
