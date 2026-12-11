import { AppShell } from "@/components/shell/app-shell";

/**
 * Pages for signed-in people. The proxy already sends signed-out visitors to sign-in; each page
 * also calls requireUser(), the authoritative check, before it reads any data.
 */
export default function SignedInLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
