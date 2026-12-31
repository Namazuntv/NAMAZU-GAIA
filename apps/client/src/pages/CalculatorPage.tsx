import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CARBON_CATEGORIES, type CarbonCategory, type CarbonInput } from "@namazu/shared";
import { CategoryBar } from "../components/carbon/CategoryBar";
import { SourcesList } from "../components/carbon/SourcesList";
import { Field } from "../components/forms/Field";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { calculate, getCatalog, saveEntry } from "../features/carbon/api";
import {
  buildInput,
  currentPeriod,
  fieldsByCategory,
  formatKg,
  hasAnyAmount,
  localeOf,
  localized,
  type AmountDraft,
} from "../features/carbon/model";
import { useAuthStore } from "../lib/auth-store";
import { errorMessage } from "../lib/errors";
import { useDebouncedValue } from "../lib/use-debounced-value";
import { useTheme } from "../theme/ThemeProvider";

export function CalculatorPage() {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.resolvedLanguage);
  const { theme } = useTheme();
  const status = useAuthStore((s) => s.status);
  const profileCountry = useAuthStore((s) => s.user?.countryCode ?? "");
  const queryClient = useQueryClient();

  const catalogQuery = useQuery({
    queryKey: ["carbon", "catalog"],
    queryFn: getCatalog,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const [draft, setDraft] = useState<AmountDraft>({});
  const [category, setCategory] = useState<CarbonCategory>("transport");
  const [countryChoice, setCountryChoice] = useState<string | undefined>(undefined);
  const [period, setPeriod] = useState(currentPeriod());

  // Sin elección explícita se usa el país del perfil. "" significa promedio global.
  const country = countryChoice ?? profileCountry;
  const countryParam = country === "" ? null : country;

  // El cálculo en vivo espera 400 ms tras la última tecla y no depende del mes elegido.
  const built = buildInput(draft, countryParam, undefined);
  const liveKey = built.ok && hasAnyAmount(built.input) ? JSON.stringify(built.input) : null;
  const debouncedKey = useDebouncedValue(liveKey, 400);
  const live = useQuery({
    queryKey: ["carbon", "calculate", debouncedKey],
    queryFn: () => calculate(JSON.parse(debouncedKey ?? "{}") as CarbonInput),
    enabled: debouncedKey !== null,
    placeholderData: keepPreviousData,
  });

  const saveBuild = buildInput(draft, countryParam, period === "" ? undefined : period);
  const canSave = saveBuild.ok && hasAnyAmount(saveBuild.input);
  const save = useMutation({
    mutationFn: (input: CarbonInput) => saveEntry(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["carbon", "entries"] });
    },
  });

  if (catalogQuery.isError) {
    return (
      <Alert tone="error">
        <div className="flex flex-wrap items-center gap-3">
          <span>{t("status.error")}</span>
          <Button variant="secondary" onClick={() => void catalogQuery.refetch()}>
            {t("status.retry")}
          </Button>
        </div>
      </Alert>
    );
  }
  if (!catalogQuery.data) return <p role="status">{t("status.loading")}</p>;

  const catalog = catalogQuery.data;
  const labels = Object.fromEntries(catalog.fields.map((f) => [f.key, localized(f.label, locale)]));
  const categoryLabels = Object.fromEntries(
    CARBON_CATEGORIES.map((c) => [c, t(`carbon.categories.${c}`)]),
  ) as Record<CarbonCategory, string>;
  const fieldsOf = fieldsByCategory(catalog.fields);
  const result = liveKey !== null ? live.data : undefined;
  const hasPendingLicense = result?.lines.some((line) => line.licenseStatus === "pendiente");

  function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveBuild.ok && canSave) save.mutate(saveBuild.input);
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-semibold text-bosque dark:text-menta">
          {t("carbon.title")}
        </h1>
        <p className="max-w-2xl text-fg-muted">{t("carbon.intro")}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <Card className="flex flex-col gap-6">
          <div role="group" aria-label={t("carbon.categoryGroup")} className="flex flex-wrap gap-2">
            {CARBON_CATEGORIES.map((c) => (
              <Button
                key={c}
                variant={category === c ? "primary" : "secondary"}
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
              >
                {categoryLabels[c]}
              </Button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {fieldsOf[category].map((field) => {
              const invalid = !built.ok && built.field === field.key;
              return (
                <Field
                  key={field.key}
                  name={field.key}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={field.max}
                  step="any"
                  label={`${localized(field.label, locale)} (${field.unit})`}
                  value={draft[field.key] ?? ""}
                  onChange={(e) =>
                    setDraft((current) => ({ ...current, [field.key]: e.target.value }))
                  }
                  error={invalid ? t("carbon.invalidAmount") : undefined}
                />
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="carbon-country" className="text-sm font-medium">
                {t("carbon.country")}
              </label>
              <select
                id="carbon-country"
                className="rounded-lg border border-line bg-surface px-3 py-2 text-fg"
                value={country}
                onChange={(e) => setCountryChoice(e.target.value)}
              >
                <option value="">{t("carbon.globalAverage")}</option>
                {[...catalog.countries]
                  .sort((a, b) =>
                    localized(a.name, locale).localeCompare(localized(b.name, locale)),
                  )
                  .map((c) => (
                    <option key={c.code} value={c.code}>
                      {localized(c.name, locale)}
                    </option>
                  ))}
              </select>
              <p className="text-xs text-fg-muted">{t("carbon.countryHint")}</p>
            </div>
          </div>
        </Card>

        <aside aria-labelledby="resultado-titulo" className="lg:sticky lg:top-6 lg:self-start">
          <Card className="flex flex-col gap-5">
            <h2 id="resultado-titulo" className="text-lg font-semibold">
              {t("carbon.result")}
            </h2>

            {!built.ok && <Alert tone="error">{t("carbon.fixFields")}</Alert>}

            {built.ok && !hasAnyAmount(built.input) && (
              <p className="text-fg-muted">{t("carbon.empty")}</p>
            )}

            {result && (
              <div
                className={`flex flex-col gap-5 transition-opacity ${live.isFetching ? "opacity-60" : ""}`}
              >
                <div>
                  <p className="text-sm text-fg-muted">{t("carbon.total")}</p>
                  <p aria-live="polite" className="text-5xl font-semibold tabular-nums">
                    {formatKg(result.totalKgCo2e, locale)}
                  </p>
                  <p className="text-sm text-fg-muted">{t("carbon.totalUnit")}</p>
                </div>

                <CategoryBar
                  byCategory={result.byCategory}
                  total={result.totalKgCo2e}
                  mode={theme}
                  locale={locale}
                  labels={categoryLabels}
                  unit="kg"
                  summary={t("carbon.breakdownSummary", {
                    total: formatKg(result.totalKgCo2e, locale),
                  })}
                />

                {result.usedGlobalFactors && <Alert tone="info">{t("carbon.globalNotice")}</Alert>}
                {hasPendingLicense && <Alert tone="info">{t("carbon.pendingNotice")}</Alert>}

                <details>
                  <summary className="cursor-pointer text-sm font-medium">
                    {t("carbon.detail")}
                  </summary>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <caption className="sr-only">{t("carbon.detail")}</caption>
                      <thead>
                        <tr className="border-b border-line">
                          <th scope="col" className="py-2 pr-3 font-medium">
                            {t("carbon.table.item")}
                          </th>
                          <th scope="col" className="py-2 pr-3 text-right font-medium">
                            {t("carbon.table.quantity")}
                          </th>
                          <th scope="col" className="py-2 pr-3 text-right font-medium">
                            {t("carbon.table.kg")}
                          </th>
                          <th scope="col" className="py-2 font-medium">
                            {t("carbon.table.source")}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.lines.map((line) => (
                          <tr key={line.key} className="border-b border-line align-top">
                            <td className="py-2 pr-3">{labels[line.key] ?? line.key}</td>
                            <td className="py-2 pr-3 text-right tabular-nums">
                              {formatKg(line.quantity, locale)} {line.unit}
                            </td>
                            <td className="py-2 pr-3 text-right tabular-nums">
                              {formatKg(line.kgCo2e, locale)}
                            </td>
                            <td className="py-2 text-xs text-fg-muted">
                              {line.usedFallback ? `${t("carbon.fallbackLine")} · ` : ""}
                              {t("carbon.lineSource", {
                                source: line.sourceName,
                                year: line.sourceYear,
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </div>
            )}

            <div className="border-t border-line pt-5">
              {status === "authenticated" ? (
                <form noValidate onSubmit={onSave} className="flex flex-col gap-4">
                  <Field
                    name="period"
                    type="month"
                    label={t("carbon.period")}
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    error={
                      !saveBuild.ok && saveBuild.field === "period"
                        ? t("carbon.invalidPeriod")
                        : undefined
                    }
                  />
                  <div>
                    <Button type="submit" disabled={!canSave || save.isPending}>
                      {t("carbon.save")}
                    </Button>
                  </div>
                  {save.isSuccess && (
                    <Alert tone="success">
                      {t("carbon.saved")}{" "}
                      <Link className="underline" to="/historial">
                        {t("carbon.viewHistory")}
                      </Link>
                    </Alert>
                  )}
                  {save.isError && <Alert tone="error">{errorMessage(save.error, t)}</Alert>}
                </form>
              ) : (
                <p className="text-sm text-fg-muted">
                  {t("carbon.loginToSave")}{" "}
                  <Link className="underline" to="/entrar">
                    {t("nav.login")}
                  </Link>
                </p>
              )}
            </div>
          </Card>
        </aside>
      </div>

      <Card>
        <SourcesList sources={catalog.sources} />
      </Card>
    </div>
  );
}
