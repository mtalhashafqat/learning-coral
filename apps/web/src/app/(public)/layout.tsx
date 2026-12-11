import { AppShell } from "@/components/shell/app-shell";

/** Pages anyone can open, signed in or not (invitations, the cookie notice). */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
