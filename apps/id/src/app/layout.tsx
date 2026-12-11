import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { PaletteScript } from "@lc/ui/components/palette-script";
import { ThemeProvider } from "@lc/ui/components/theme-provider";
import { Toaster } from "@lc/ui/components/sonner";
import { CookieConsent } from "@lc/core/components/cookie-consent";
import { textDirection } from "@lc/core/lib/i18n/config";
import "./globals.css";

// next/font downloads the font at build time and serves it from our own domain,
// so visitors' browsers never contact Google (keeps us GDPR-friendly).
const geist = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });
// Brand display face for headings and large titles (variable font: weight and optical size).
const bricolage = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["opsz"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("App");
  return {
    title: { default: t("name"), template: `%s · ${t("name")}` },
    description: t("description"),
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const t = await getTranslations("App");
  return (
    // suppressHydrationWarning: next-themes (light/dark) and PaletteScript (coral/zinc) set
    // attributes on <html> before React loads.
    <html
      lang={locale}
      dir={textDirection(locale)}
      suppressHydrationWarning
      className={`${geist.variable} ${geistMono.variable} ${bricolage.variable} h-full font-sans antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <PaletteScript />
        <NextIntlClientProvider>
          <ThemeProvider>
            <a
              href="#main"
              className="sr-only z-50 rounded-md bg-background px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:fixed focus:start-2 focus:top-2"
            >
              {t("skipToContent")}
            </a>
            {children}
            <CookieConsent />
            <Toaster />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
