import { useTranslation } from "react-i18next";
import { Alert } from "../components/ui/Alert";
import { Card } from "../components/ui/Card";

export type LegalPageKind = "privacy" | "terms";

const SECTIONS: Record<LegalPageKind, string[]> = {
  privacy: ["data", "purposes", "providers", "retention", "rights", "cookies", "pending"],
  terms: ["use", "estimates", "content", "accounts", "liability", "changes"],
};

/** Política de privacidad y términos. Texto de borrador: requiere revisión legal antes de la beta. */
export function LegalPage({ page }: { page: LegalPageKind }) {
  const { t } = useTranslation();
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="font-display text-3xl font-semibold text-bosque dark:text-menta">
        {t(`legal.${page}.title`)}
      </h1>
      <Alert tone="info">{t("legal.draftNotice")}</Alert>
      {SECTIONS[page].map((key) => (
        <Card key={key} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{t(`legal.${page}.sections.${key}.title`)}</h2>
          <p className="text-fg-muted">{t(`legal.${page}.sections.${key}.body`)}</p>
        </Card>
      ))}
    </article>
  );
}
