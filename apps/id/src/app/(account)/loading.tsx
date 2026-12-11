import { useTranslations } from "next-intl";
import { Skeleton } from "@lc/ui/components/skeleton";

export default function Loading() {
  const t = useTranslations("Common");
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <span className="sr-only" role="status">
        {t("loading")}
      </span>
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
    </div>
  );
}
