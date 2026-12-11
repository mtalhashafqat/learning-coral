import { Logo } from "@lc/core/components/shell/logo";
import { SiteFooter } from "@lc/core/components/shell/site-footer";
import { ThemeToggle } from "@lc/core/components/shell/theme-toggle";

/** First-time setup: a calm page with no institution navigation, since there is no institution yet. */
export default function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
        <Logo />
        <ThemeToggle />
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-8 outline-none"
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
