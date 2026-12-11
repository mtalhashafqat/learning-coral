import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LinkProblemCard } from "./link-problem";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.link");
  return { title: t("metaTitle") };
}

export default function LinkProblemPage() {
  return (
    // Reads the address (including the part after #), which is only known in the browser.
    <Suspense>
      <LinkProblemCard />
    </Suspense>
  );
}
