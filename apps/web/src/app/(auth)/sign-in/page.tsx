import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { SignInForm } from "./sign-in-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.signIn");
  return { title: t("title") };
}

export default function SignInPage() {
  return (
    // The form reads ?next= from the URL, which is only known per request.
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
