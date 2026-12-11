import { Logo } from "@lc/core/components/shell/logo";
import { SiteFooter } from "@lc/core/components/shell/site-footer";
import { ThemeToggle } from "@lc/core/components/shell/theme-toggle";

/** Sign-in, sign-up and password pages: a centred card without the app navigation. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4">
        <Logo />
        <ThemeToggle />
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="flex flex-1 items-center justify-center px-4 py-8 outline-none"
      >
        <div className="w-full max-w-sm">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
