import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "@lc/core/test/axe";
import { renderWithIntl } from "@lc/core/test/render";
import { withCoreMessages } from "@lc/core/lib/i18n/messages";
import appMessages from "../../../messages/en.json";
import { OnboardingForm } from "./onboarding-form";

const checkSlug = vi.fn();
vi.mock("./actions", () => ({
  checkSlug: (slug: string) => checkSlug(slug),
  createInstitution: vi.fn(),
}));

const messages = withCoreMessages(appMessages);

function renderForm() {
  return renderWithIntl(
    <OnboardingForm
      name="Ada"
      countries={[{ value: "PK", label: "Pakistan" }]}
      timeZones={[{ value: "UTC", label: "UTC" }]}
      addressSuffix=".learningcoral.test"
      accountUrl="https://id.learningcoral.test/"
    />,
    messages,
  );
}

describe("owner onboarding", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    checkSlug.mockReset();
  });

  it("is accessible and suggests an address from the name", async () => {
    const { container } = renderForm();
    fireEvent.change(screen.getByLabelText("Institution name"), {
      target: { value: "Greenfield School" },
    });
    expect(screen.getByLabelText("Web address")).toHaveValue("greenfield-school");
    expect(screen.getByText(".learningcoral.test")).toBeInTheDocument();
    vi.useRealTimers();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("keeps only the first part of a pasted address and says so", () => {
    checkSlug.mockResolvedValue({ slug: "greenfield", status: "available" });
    renderForm();
    fireEvent.change(screen.getByLabelText("Web address"), {
      target: { value: "https://www.greenfield.edu.pk/home" },
    });
    expect(screen.getByLabelText("Web address")).toHaveValue("greenfield");
    expect(screen.getByRole("status")).toHaveTextContent(
      "We kept only “greenfield” from the address you entered.",
    );
  });

  it("checks the address as it's typed and shows the answer", async () => {
    checkSlug.mockResolvedValue({ slug: "taken", status: "unavailable", reason: "slugTaken" });
    renderForm();
    fireEvent.change(screen.getByLabelText("Web address"), { target: { value: "Taken" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(checkSlug).toHaveBeenCalledTimes(1);
    expect(checkSlug).toHaveBeenCalledWith("taken");
    expect(screen.getByLabelText("Web address")).toHaveAccessibleDescription(
      expect.stringContaining("This address is already taken."),
    );
  });
});
