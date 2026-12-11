import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axeViolations } from "../../test/axe";
import { renderWithIntl } from "../../test/render";
import { TextField } from "./text-field";

describe("TextField", () => {
  it("links the label and hint to the input", async () => {
    const { container } = renderWithIntl(
      <TextField name="email" label="Email" description="We never share it." />,
    );
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("name", "email");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).toHaveAccessibleDescription("We never share it.");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("marks the input invalid and announces translated errors", async () => {
    const { container } = renderWithIntl(
      <TextField name="email" label="Email" errors={["emailInvalid"]} />,
    );
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid email address.");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email address.");
    expect(await axeViolations(container)).toEqual([]);
  });
});
