import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { ThemeProvider } from "@lc/ui/components/theme-provider";
import { Toaster } from "@lc/ui/components/sonner";
import { CookieConsent } from "@lc/core/components/cookie-consent";
import { textDirection } from "@lc/core/lib/i18n/config";
import "./globals.css";

// next/font downloads the font at build time and serves it from our own domain,
// so visitors' browsers never contact Google (keeps us GDPR-friendly).
const geist = Geist({ variable: "--font-sans", subsets: ["latin"] });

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
    // suppressHydrationWarning: next-themes sets the theme class on <html> before React loads.
    <html
      lang={locale}
      dir={textDirection(locale)}
      suppressHydrationWarning
      className={`${geist.variable} h-full font-sans antialiased`}
    >
      <body className="flex min-h-full flex-col">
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
