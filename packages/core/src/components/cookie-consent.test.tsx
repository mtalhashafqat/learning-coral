import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { axeViolations } from "../test/axe";
import { renderWithIntl } from "../test/render";
import { CONSENT_COOKIE } from "../lib/consent";
import { CookieConsent, CookieSettingsButton } from "./cookie-consent";

function clearCookies() {
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim();
    if (name) document.cookie = `${name}=; Max-Age=0; Path=/`;
  }
}

describe("CookieConsent", () => {
  beforeEach(clearCookies);

  it("asks until a choice is made, with equally easy options", async () => {
    const { container } = renderWithIntl(<CookieConsent />);
    const banner = screen.getByRole("region", { name: "Cookies" });
    expect(banner).toBeVisible();
    expect(screen.getByRole("button", { name: "Essential only" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Allow optional cookies" })).toBeVisible();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("stores 'essential only' and hides, then reopens from the footer", async () => {
    const user = userEvent.setup();
    renderWithIntl(
      <>
        <CookieConsent />
        <CookieSettingsButton />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Essential only" }));
    expect(document.cookie).toContain(`${CONSENT_COOKIE}=v1.analytics-0`);
    expect(screen.queryByRole("region", { name: "Cookies" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cookie settings" }));
    expect(screen.getByRole("region", { name: "Cookies" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Allow optional cookies" }));
    expect(document.cookie).toContain(`${CONSENT_COOKIE}=v1.analytics-1`);
  });
});
