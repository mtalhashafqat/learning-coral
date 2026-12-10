import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ThemeProvider } from "@lc/ui/components/theme-provider";
import { Toaster } from "@lc/ui/components/sonner";
import "./globals.css";

// next/font downloads the font at build time and serves it from our own domain,
// so visitors' browsers never contact Google (keeps us GDPR-friendly).
const geist = Geist({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Learning Coral", template: "%s · Learning Coral" },
  description: "The Learning Coral app for schools, teachers, students and parents.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: next-themes sets the theme class on <html> before React loads.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geist.variable} h-full font-sans antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
