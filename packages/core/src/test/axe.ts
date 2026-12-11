import axe from "axe-core";

/** Runs axe-core on a rendered container and returns the violations (empty means accessible). */
export async function axeViolations(container: Element) {
  const results = await axe.run(container, {
    // jsdom can't compute colours, so contrast is checked in the browser, not here.
    rules: { "color-contrast": { enabled: false } },
  });
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}
