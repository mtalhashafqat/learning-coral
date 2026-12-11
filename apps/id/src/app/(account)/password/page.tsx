import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireUser } from "@lc/core/lib/auth/session";
import { UpdatePasswordForm } from "./update-password-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account.password");
  return { title: t("title") };
}

export default async function PasswordPage() {
  await requireUser(() => redirect("/sign-in?next=/password"));
  return (
    <div className="mx-auto w-full max-w-sm">
      <UpdatePasswordForm />
    </div>
  );
}
