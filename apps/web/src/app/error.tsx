"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@lc/ui/components/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("Error");
  useEffect(() => {
    // Production errors carry only a digest; the details stay in the server logs.
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <div
      role="alert"
      className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center"
    >
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="max-w-md text-muted-foreground">{t("body")}</p>
      {digest ? (
        <p className="text-xs text-muted-foreground">{t("reference", { digest })}</p>
      ) : null}
      <Button onClick={() => retry()}>{t("retry")}</Button>
    </div>
  );
}
