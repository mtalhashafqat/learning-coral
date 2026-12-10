"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Light and dark themes (zinc). Follows the visitor's system setting by default and
 * stores an explicit choice in localStorage only (no cookie, nothing sent to a server).
 * The shadcn starter's single-key "d" theme hotkey is left out on purpose: single-character
 * shortcuts conflict with screen readers and speech input (WCAG 2.1.4).
 */
function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}

export { ThemeProvider };
