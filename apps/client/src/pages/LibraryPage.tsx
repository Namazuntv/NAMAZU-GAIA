import { useState } from "react";
import { useTranslation } from "react-i18next";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { LIBRARY_KINDS, type LibraryKind } from "@namazu/shared";
import { EntryCard } from "../components/library/EntryCard";
import { Field } from "../components/forms/Field";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { getCatalog } from "../features/carbon/api";
import { localeOf, localized } from "../features/carbon/model";
import { listLibrary } from "../features/library/api";
import { errorMessage } from "../lib/errors";
import { useDebouncedValue } from "../lib/use-debounced-value";

const PAGE_SIZE = 24;

export function LibraryPage() {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.resolvedLanguage);
  const [kind, setKind] = useState<LibraryKind>("species");
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const q = useDebouncedValue(search.trim(), 350);
  // El filtro de país solo aplica a áreas naturales: en otros tipos no se envía.
  const countryFilter = kind === "natural-area" && country !== "" ? country : undefined;

  const catalog = useQuery({
    queryKey: ["carbon", "catalog"],
    queryFn: getCatalog,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const list = useInfiniteQuery({
    queryKey: ["library", kind, q, countryFilter ?? ""],
    queryFn: ({ pageParam }) =>
      listLibrary({
        kind,
        q: q || undefined,
        country: countryFilter,
        offset: pageParam,
        limit: PAGE_SIZE,
      }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      last.hasMore ? pages.reduce((total, page) => total + page.entries.length, 0) : undefined,
    placeholderData: keepPreviousData,
  });

  const countryNames = new Map(
    (catalog.data?.countries ?? []).map((c) => [c.code, localized(c.name, locale)]),
  );
  const entries = list.data?.pages.flatMap((page) => page.entries) ?? [];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-semibold text-bosque dark:text-menta">
          {t("library.title")}
        </h1>
        <p className="max-w-2xl text-fg-muted">{t("library.intro")}</p>
      </header>

      <section aria-label={t("library.filters")} className="flex flex-col gap-4">
        <div role="group" aria-label={t("library.kindGroup")} className="flex flex-wrap gap-2">
          {LIBRARY_KINDS.map((k) => (
            <Button
              key={k}
              variant={kind === k ? "primary" : "secondary"}
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
            >
              {t(`library.kinds.${k}`)}
            </Button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            name="library-search"
            type="search"
            label={t("library.search")}
            hint={t("library.searchHint")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {kind === "natural-area" && (
            <div className="flex flex-col gap-1">
              <label htmlFor="library-country" className="text-sm font-medium">
                {t("library.country")}
              </label>
              <select
                id="library-country"
                className="rounded-lg border border-line bg-surface px-3 py-2 text-fg"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                <option value="">{t("library.allCountries")}</option>
                {[...(catalog.data?.countries ?? [])]
                  .sort((a, b) =>
                    localized(a.name, locale).localeCompare(localized(b.name, locale)),
                  )
                  .map((c) => (
                    <option key={c.code} value={c.code}>
                      {localized(c.name, locale)}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {list.isError && (
        <Alert tone="error">
          <div className="flex flex-wrap items-center gap-3">
            <span>{errorMessage(list.error, t)}</span>
            <Button variant="secondary" onClick={() => void list.refetch()}>
              {t("status.retry")}
            </Button>
          </div>
        </Alert>
      )}

      {list.isPending && !list.isError && <p role="status">{t("status.loading")}</p>}

      {list.isSuccess && entries.length === 0 && <Alert tone="info">{t("library.empty")}</Alert>}

      {entries.length > 0 && (
        <div className={list.isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <p className="mb-4 text-sm text-fg-muted" aria-live="polite">
            {t("library.shown", { count: entries.length })}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {entries.map((entry) => (
              <li key={entry.id} className="list-none">
                <EntryCard
                  entry={entry}
                  locale={locale}
                  countryName={
                    entry.kind === "natural-area" ? countryNames.get(entry.countryCode) : undefined
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      {list.hasNextPage && (
        <div>
          <Button
            variant="secondary"
            disabled={list.isFetchingNextPage}
            onClick={() => void list.fetchNextPage()}
          >
            {t("library.loadMore")}
          </Button>
        </div>
      )}

      <p className="text-xs text-fg-muted">{t("library.disclaimer")}</p>
    </div>
  );
}
