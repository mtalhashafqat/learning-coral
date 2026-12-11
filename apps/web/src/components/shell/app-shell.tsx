import { SiteFooter } from "@lc/core/components/shell/site-footer";
import { SiteHeader } from "./site-header";

/** Header, main content and footer shared by every signed-in and public page. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 outline-none"
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
