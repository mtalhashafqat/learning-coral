import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { coreMessages } from "../lib/i18n/messages";

/** Renders a component with English messages (the shared ones unless an app passes its own). */
export function renderWithIntl(ui: React.ReactElement, messages: object = coreMessages) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages as never} timeZone="UTC">
      {ui}
    </NextIntlClientProvider>,
  );
}
