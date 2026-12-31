import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ChallengeAdmin, ChallengeAdminInput } from "@namazu/shared";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { CheckboxField } from "../forms/CheckboxField";
import { Field } from "../forms/Field";
import { SelectField } from "../forms/SelectField";

interface ChallengeFormProps {
  initial: ChallengeAdmin | null;
  pending: boolean;
  error: string | null;
  onSubmit: (input: ChallengeAdminInput) => void;
  onCancel: () => void;
}

const CATEGORIES = ["transport", "energy", "food", "waste"] as const;

/** Alta y edición de un reto. La clave solo se escribe al crear: después es estable. */
export function ChallengeForm({ initial, pending, error, onSubmit, onCancel }: ChallengeFormProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState({
    key: initial?.key ?? "",
    titleEs: initial?.title.es ?? "",
    titleEn: initial?.title.en ?? "",
    descEs: initial?.description.es ?? "",
    descEn: initial?.description.en ?? "",
    category: initial?.category ?? "transport",
    targetDays: String(initial?.targetDays ?? 3),
    points: String(initial?.points ?? 10),
    active: initial?.active ?? true,
  });
  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit({
      key: draft.key.trim(),
      title: { es: draft.titleEs.trim(), en: draft.titleEn.trim() },
      description: { es: draft.descEs.trim(), en: draft.descEn.trim() },
      category: draft.category,
      targetDays: Number(draft.targetDays),
      points: Number(draft.points),
      active: draft.active,
    });
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-4 sm:grid-cols-2"
      aria-label={t("admin.challenges.formLabel")}
    >
      <Field
        name="challenge-key"
        label={t("admin.challenges.key")}
        hint={t("admin.challenges.keyHint")}
        value={draft.key}
        disabled={initial !== null}
        onChange={(e) => set("key", e.target.value)}
        required
      />
      <SelectField
        label={t("admin.challenges.category")}
        value={draft.category}
        onChange={(e) => set("category", e.target.value as ChallengeAdminInput["category"])}
        options={CATEGORIES.map((c) => ({ value: c, label: t(`carbon.categories.${c}`) }))}
      />
      <Field
        name="challenge-title-es"
        label={t("admin.challenges.titleEs")}
        value={draft.titleEs}
        onChange={(e) => set("titleEs", e.target.value)}
        required
      />
      <Field
        name="challenge-title-en"
        label={t("admin.challenges.titleEn")}
        value={draft.titleEn}
        onChange={(e) => set("titleEn", e.target.value)}
        required
      />
      <Field
        name="challenge-desc-es"
        label={t("admin.challenges.descEs")}
        value={draft.descEs}
        onChange={(e) => set("descEs", e.target.value)}
        required
      />
      <Field
        name="challenge-desc-en"
        label={t("admin.challenges.descEn")}
        value={draft.descEn}
        onChange={(e) => set("descEn", e.target.value)}
        required
      />
      <Field
        name="challenge-days"
        type="number"
        min={1}
        max={60}
        label={t("admin.challenges.targetDays")}
        value={draft.targetDays}
        onChange={(e) => set("targetDays", e.target.value)}
        required
      />
      <Field
        name="challenge-points"
        type="number"
        min={1}
        max={100}
        label={t("admin.challenges.points")}
        value={draft.points}
        onChange={(e) => set("points", e.target.value)}
        required
      />
      <div className="sm:col-span-2">
        <CheckboxField
          label={t("admin.challenges.active")}
          checked={draft.active}
          onChange={(e) => set("active", e.target.checked)}
        />
      </div>

      {error && (
        <div className="sm:col-span-2">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {t("admin.save")}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t("admin.cancel")}
        </Button>
      </div>
    </form>
  );
}
