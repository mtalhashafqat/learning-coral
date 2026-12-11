import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { PaletteScript } from "@lc/ui/components/palette-script";
import { ThemeProvider } from "@lc/ui/components/theme-provider";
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

export const metadata: Metadata = {
  title: { default: "Learning Coral", template: "%s · Learning Coral" },
  description: "Learning Coral: one place for institutions, teachers, students and parents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: next-themes (light/dark) and PaletteScript (coral/zinc) set
    // attributes on <html> before React loads.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geist.variable} ${geistMono.variable} ${bricolage.variable} h-full font-sans antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <PaletteScript />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
