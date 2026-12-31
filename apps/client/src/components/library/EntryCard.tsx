import { useTranslation } from "react-i18next";
import type { Locale, LibraryEntry } from "@namazu/shared";
import { commonNamesFor, displayName } from "../../features/library/model";
import { formatDate, formatKg } from "../../features/carbon/model";
import { Card } from "../ui/Card";

interface EntryCardProps {
  entry: LibraryEntry;
  locale: Locale;
  countryName?: string;
}

/** Ficha de la biblioteca con su fuente, licencia y fecha de revisión. */
export function EntryCard({ entry, locale, countryName }: EntryCardProps) {
  const { t } = useTranslation();
  const title = displayName(entry, locale);
  const common = commonNamesFor(entry, locale);

  return (
    <Card className="flex h-full flex-col gap-3 p-5">
      <h2
        className={`text-lg font-semibold text-bosque dark:text-menta ${entry.kind === "species" ? "italic" : ""}`}
      >
        {title}
      </h2>

      {entry.kind === "species" && (
        <dl className="grid gap-1 text-sm">
          {common && (
            <div>
              <dt className="inline text-fg-muted">{t("library.commonNames")}: </dt>
              <dd className="inline">{common}</dd>
            </div>
          )}
          <div>
            <dt className="inline text-fg-muted">{t("library.group")}: </dt>
            <dd className="inline">{entry.taxonGroup}</dd>
          </div>
          <div>
            <dt className="inline text-fg-muted">{t("library.iucn")}: </dt>
            <dd className="inline">
              {entry.iucnStatus ? entry.iucnStatus : t("library.iucnPending")}
            </dd>
          </div>
          {entry.reportedStatuses.length > 0 && (
            <div>
              <dt className="inline text-fg-muted">{t("library.reported")}: </dt>
              <dd className="inline">{entry.reportedStatuses.join(", ")}</dd>
            </div>
          )}
        </dl>
      )}

      {entry.kind === "ecosystem" && (
        <>
          <p className="text-sm">{entry.description[locale]}</p>
          <p className="text-sm text-fg-muted">
            {t("library.region")}: {entry.region}
          </p>
          {entry.threats && (
            <p className="text-sm">
              <span className="text-fg-muted">{t("library.threats")}: </span>
              {entry.threats[locale]}
            </p>
          )}
        </>
      )}

      {entry.kind === "natural-area" && (
        <>
          <p className="text-sm">{entry.description[locale]}</p>
          <dl className="grid gap-1 text-sm">
            <div>
              <dt className="inline text-fg-muted">{t("library.protection")}: </dt>
              <dd className="inline">{entry.protectionCategory}</dd>
            </div>
            <div>
              <dt className="inline text-fg-muted">{t("library.country")}: </dt>
              <dd className="inline">{countryName ?? entry.countryCode}</dd>
            </div>
            {entry.areaKm2 !== null && (
              <div>
                <dt className="inline text-fg-muted">{t("library.area")}: </dt>
                <dd className="inline">{formatKg(entry.areaKm2, locale)} km²</dd>
              </div>
            )}
          </dl>
        </>
      )}

      <footer className="mt-auto flex flex-col gap-1 border-t border-line pt-3 text-xs text-fg-muted">
        <p>
          {t("library.source")}:{" "}
          <a
            className="underline"
            href={entry.source.url}
            rel="noreferrer noopener"
            target="_blank"
          >
            {entry.source.name}
            <span className="sr-only"> ({t("carbon.sources.newWindow")})</span>
          </a>{" "}
          · {entry.source.license}
        </p>
        {entry.reviewedAt && (
          <p>{t("library.reviewedOn", { date: formatDate(entry.reviewedAt, locale) })}</p>
        )}
      </footer>
    </Card>
  );
}
