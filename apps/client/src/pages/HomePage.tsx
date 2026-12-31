import { useTranslation } from "react-i18next";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";

export function HomePage() {
  const { t } = useTranslation();

  return (
    <section className="flex flex-col gap-8">
      <div className="max-w-2xl space-y-4">
        <h1 className="font-display text-4xl font-semibold text-bosque dark:text-menta">
          {t("home.title")}
        </h1>
        <p className="text-lg text-fg-muted">{t("app.tagline")}</p>
        <Button>{t("home.cta")}</Button>
      </div>

      <ul className="grid gap-4 md:grid-cols-3">
        {(["calculate", "history", "explore"] as const).map((key) => (
          <li key={key}>
            <Card>
              <h2 className="text-lg font-semibold">{t(`home.cards.${key}`)}</h2>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
