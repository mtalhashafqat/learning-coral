import { Logo } from "@lc/core/components/shell/logo";
import { SiteFooter } from "@lc/core/components/shell/site-footer";
import { ThemeToggle } from "@lc/core/components/shell/theme-toggle";

/** The account area: wide content, no institution navigation (that lives in the web app). */
export default function AccountLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4">
          <Logo />
          <ThemeToggle />
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 outline-none"
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
