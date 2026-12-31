import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { PLACE_CATEGORIES, type Place, type PlaceFields } from "@namazu/shared";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { CheckboxField } from "../forms/CheckboxField";
import { Field } from "../forms/Field";
import { SelectField } from "../forms/SelectField";

interface PlaceFormProps {
  initial: Place | null;
  pending: boolean;
  error: string | null;
  onSubmit: (input: PlaceFields) => void;
  onCancel: () => void;
}

/** Alta y edición de un lugar del mapa. Cada lugar cita la fuente de donde sale. */
export function PlaceForm({ initial, pending, error, onSubmit, onCancel }: PlaceFormProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState({
    name: initial?.name ?? "",
    category: initial?.category ?? "recycling",
    address: initial?.address ?? "",
    lat: String(initial?.location.lat ?? ""),
    lng: String(initial?.location.lng ?? ""),
    sourceName: initial?.source.name ?? "",
    sourceUrl: initial?.source.url ?? "",
    sourceLicense: initial?.source.license ?? "",
    published: initial?.published ?? false,
  });
  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit({
      name: draft.name.trim(),
      category: draft.category,
      address: draft.address.trim() === "" ? null : draft.address.trim(),
      location: { lat: Number(draft.lat), lng: Number(draft.lng) },
      source: {
        name: draft.sourceName.trim(),
        url: draft.sourceUrl.trim(),
        license: draft.sourceLicense.trim(),
      },
      published: draft.published,
    });
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-4 sm:grid-cols-2"
      aria-label={t("admin.places.formLabel")}
    >
      <Field
        name="place-name"
        label={t("admin.places.name")}
        value={draft.name}
        onChange={(e) => set("name", e.target.value)}
        required
      />
      <SelectField
        label={t("admin.places.category")}
        value={draft.category}
        onChange={(e) => set("category", e.target.value as PlaceFields["category"])}
        options={PLACE_CATEGORIES.map((c) => ({
          value: c,
          label: t(`admin.places.categories.${c}`),
        }))}
      />
      <Field
        name="place-address"
        label={t("admin.places.address")}
        value={draft.address}
        onChange={(e) => set("address", e.target.value)}
      />
      <div className="hidden sm:block" aria-hidden="true" />
      <Field
        name="place-lat"
        type="number"
        step="any"
        min={-90}
        max={90}
        label={t("admin.places.lat")}
        value={draft.lat}
        onChange={(e) => set("lat", e.target.value)}
        required
      />
      <Field
        name="place-lng"
        type="number"
        step="any"
        min={-180}
        max={180}
        label={t("admin.places.lng")}
        value={draft.lng}
        onChange={(e) => set("lng", e.target.value)}
        required
      />
      <Field
        name="place-source-name"
        label={t("admin.sourceName")}
        value={draft.sourceName}
        onChange={(e) => set("sourceName", e.target.value)}
        required
      />
      <Field
        name="place-source-url"
        type="url"
        label={t("admin.sourceUrl")}
        value={draft.sourceUrl}
        onChange={(e) => set("sourceUrl", e.target.value)}
        required
      />
      <Field
        name="place-source-license"
        label={t("admin.sourceLicense")}
        value={draft.sourceLicense}
        onChange={(e) => set("sourceLicense", e.target.value)}
        required
      />
      <div className="sm:col-span-2">
        <CheckboxField
          label={t("admin.places.published")}
          checked={draft.published}
          onChange={(e) => set("published", e.target.checked)}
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
