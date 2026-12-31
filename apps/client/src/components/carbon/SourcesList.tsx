import { useTranslation } from "react-i18next";
import type { CarbonCatalog } from "@namazu/shared";

/** Fuentes de los factores con su licencia. Nunca se oculta una licencia pendiente. */
export function SourcesList({ sources }: { sources: CarbonCatalog["sources"] }) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="fuentes-factores" className="flex flex-col gap-3">
      <h2 id="fuentes-factores" className="text-lg font-semibold">
        {t("carbon.sources.title")}
      </h2>
      <ul className="flex flex-col gap-3 text-sm">
        {sources.map((source) => (
          <li key={source.id} className="flex flex-col gap-1">
            <span className="font-medium">
              {source.name} ({source.year}) · {source.license} ·{" "}
              {source.licenseStatus === "verificada"
                ? t("carbon.sources.verified")
                : t("carbon.sources.pending")}
            </span>
            <span className="text-xs text-fg-muted">{source.attribution}</span>
            <a
              className="text-xs text-bosque underline dark:text-menta"
              href={source.url}
              rel="noreferrer noopener"
              target="_blank"
            >
              {t("carbon.sources.link")}
              <span className="sr-only"> ({t("carbon.sources.newWindow")})</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
