import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MonthlyChart } from "../components/carbon/MonthlyChart";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { deleteEntry, listEntries } from "../features/carbon/api";
import { formatDate, formatKg, localeOf, monthlyTotals } from "../features/carbon/model";
import { errorMessage } from "../lib/errors";
import { useTheme } from "../theme/ThemeProvider";

export function HistoryPage() {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.resolvedLanguage);
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const query = useQuery({ queryKey: ["carbon", "entries"], queryFn: listEntries });
  const remove = useMutation({
    mutationFn: (id: string) => deleteEntry(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["carbon", "entries"] });
    },
  });

  if (query.isError) {
    return (
      <Alert tone="error">
        <div className="flex flex-wrap items-center gap-3">
          <span>{errorMessage(query.error, t)}</span>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            {t("status.retry")}
          </Button>
        </div>
      </Alert>
    );
  }
  if (!query.data) return <p role="status">{t("status.loading")}</p>;

  const entries = query.data;
  const title = (
    <h1 className="font-display text-3xl font-semibold text-bosque dark:text-menta">
      {t("carbon.history.title")}
    </h1>
  );

  if (entries.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {title}
        <p className="text-fg-muted">{t("carbon.history.empty")}</p>
        <div>
          <Link
            to="/calculadora"
            className="inline-flex rounded-lg bg-bosque px-4 py-2 text-sm font-medium text-white hover:bg-bosque-600"
          >
            {t("carbon.history.goCalculator")}
          </Link>
        </div>
      </div>
    );
  }

  const monthly = monthlyTotals(entries);
  const chartLabel = t("carbon.history.chartLabel");
  const unit = t("carbon.kg");
  const newestFirst = [...entries].sort((a, b) => b.period.localeCompare(a.period));

  return (
    <div className="flex flex-col gap-8">
      {title}

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">{t("carbon.history.monthly")}</h2>
        <MonthlyChart data={monthly} mode={theme} locale={locale} label={chartLabel} unit={unit} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left text-fg-muted">
              {t("carbon.history.monthlyCaption")}
            </caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-3 font-medium">
                  {t("carbon.history.period")}
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  {t("carbon.history.total")}
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  {t("carbon.history.count")}
                </th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((m) => (
                <tr key={m.period} className="border-b border-line">
                  <td className="py-2 pr-3">{m.period}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {formatKg(m.totalKgCo2e, locale)} {unit}
                  </td>
                  <td className="py-2 text-right tabular-nums">{m.entries}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">{t("carbon.history.entries")}</h2>
        {remove.isSuccess && <Alert tone="success">{t("carbon.history.deleted")}</Alert>}
        {remove.isError && <Alert tone="error">{errorMessage(remove.error, t)}</Alert>}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{t("carbon.history.entries")}</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-3 font-medium">
                  {t("carbon.history.period")}
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  {t("carbon.history.savedOn")}
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  {t("carbon.history.country")}
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  {t("carbon.history.total")}
                </th>
                <th scope="col" className="py-2">
                  <span className="sr-only">{t("carbon.history.actions")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {newestFirst.map((entry) => (
                <tr key={entry.id} className="border-b border-line">
                  <td className="py-2 pr-3">{entry.period}</td>
                  <td className="py-2 pr-3">{formatDate(entry.createdAt, locale)}</td>
                  <td className="py-2 pr-3">{entry.countryCode ?? t("carbon.globalAverage")}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {formatKg(entry.totalKgCo2e, locale)} {unit}
                  </td>
                  <td className="py-2 text-right">
                    <Button
                      variant="ghost"
                      className="px-2 py-1"
                      disabled={remove.isPending}
                      aria-label={t("carbon.history.deleteLabel", { period: entry.period })}
                      onClick={() => remove.mutate(entry.id)}
                    >
                      {t("carbon.history.delete")}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
