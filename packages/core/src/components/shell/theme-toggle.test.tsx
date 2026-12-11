import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { PALETTE_STORAGE_KEY } from "@lc/ui/lib/palette";
import { axeViolations } from "../../test/axe";
import { renderWithIntl } from "../../test/render";
import { ThemeToggle } from "./theme-toggle";

describe("ThemeToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.palette;
  });

  it("switches the colour palette and remembers it in this browser only", async () => {
    const user = userEvent.setup();
    renderWithIntl(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: "Change theme" }));

    expect(screen.getByRole("menuitemradio", { name: "Coral" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(await axeViolations(screen.getByRole("menu"))).toEqual([]);

    await user.click(screen.getByRole("menuitemradio", { name: "Zinc" }));
    expect(document.documentElement.dataset.palette).toBe("zinc");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBe("zinc");
  });
});
