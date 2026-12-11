import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("CookiesPage");
  return { title: t("title") };
}

const ROWS = ["session", "invite", "consent", "theme"] as const;

/** What the app stores in the browser and why. Keep it in step with what the code sets. */
export default function CookiesPage() {
  const t = useTranslations("CookiesPage");
  return (
    <article className="flex max-w-3xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="text-muted-foreground">{t("intro")}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-start text-sm">
          <caption className="sr-only">{t("caption")}</caption>
          <thead>
            <tr className="border-b">
              <th scope="col" className="py-2 pe-4 text-start font-medium">
                {t("columns.name")}
              </th>
              <th scope="col" className="py-2 pe-4 text-start font-medium">
                {t("columns.purpose")}
              </th>
              <th scope="col" className="py-2 pe-4 text-start font-medium">
                {t("columns.duration")}
              </th>
              <th scope="col" className="py-2 text-start font-medium">
                {t("columns.category")}
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row} className="border-b align-top">
                <th scope="row" className="py-2 pe-4 text-start font-mono text-xs font-normal">
                  {t(`rows.${row}.name`)}
                </th>
                <td className="py-2 pe-4">{t(`rows.${row}.purpose`)}</td>
                <td className="py-2 pe-4">{t(`rows.${row}.duration`)}</td>
                <td className="py-2">{t("essential")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground">{t("optional")}</p>
    </article>
  );
}
