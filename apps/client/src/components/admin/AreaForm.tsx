import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { NaturalAreaAdmin, NaturalAreaAdminInput } from "@namazu/shared";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { Field } from "../forms/Field";

interface AreaFormProps {
  initial: NaturalAreaAdmin | null;
  pending: boolean;
  error: string | null;
  onSubmit: (input: NaturalAreaAdminInput) => void;
  onCancel: () => void;
}

/** Alta y edición de un área natural. Se guarda como borrador; publicarla es un paso aparte. */
export function AreaForm({ initial, pending, error, onSubmit, onCancel }: AreaFormProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState({
    nameEs: initial?.name.es ?? "",
    nameEn: initial?.name.en ?? "",
    descEs: initial?.description.es ?? "",
    descEn: initial?.description.en ?? "",
    protectionCategory: initial?.protectionCategory ?? "",
    countryCode: initial?.countryCode ?? "",
    areaKm2:
      initial?.areaKm2 === null || initial?.areaKm2 === undefined ? "" : String(initial.areaKm2),
    lat: initial?.location ? String(initial.location.lat) : "",
    lng: initial?.location ? String(initial.location.lng) : "",
    sourceName: initial?.source.name ?? "",
    sourceUrl: initial?.source.url ?? "",
    sourceLicense: initial?.source.license ?? "",
  });
  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const hasLocation = draft.lat.trim() !== "" && draft.lng.trim() !== "";
    onSubmit({
      source: {
        name: draft.sourceName.trim(),
        url: draft.sourceUrl.trim(),
        license: draft.sourceLicense.trim(),
      },
      fields: {
        name: { es: draft.nameEs.trim(), en: draft.nameEn.trim() },
        description: { es: draft.descEs.trim(), en: draft.descEn.trim() },
        protectionCategory: draft.protectionCategory.trim(),
        countryCode: draft.countryCode.trim().toUpperCase(),
        areaKm2: draft.areaKm2.trim() === "" ? null : Number(draft.areaKm2),
        location: hasLocation ? { lat: Number(draft.lat), lng: Number(draft.lng) } : null,
      },
    });
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-4 sm:grid-cols-2"
      aria-label={t("admin.areas.formLabel")}
    >
      <Field
        name="area-name-es"
        label={t("admin.areas.nameEs")}
        value={draft.nameEs}
        onChange={(e) => set("nameEs", e.target.value)}
        required
      />
      <Field
        name="area-name-en"
        label={t("admin.areas.nameEn")}
        value={draft.nameEn}
        onChange={(e) => set("nameEn", e.target.value)}
        required
      />
      <Field
        name="area-desc-es"
        label={t("admin.areas.descEs")}
        value={draft.descEs}
        onChange={(e) => set("descEs", e.target.value)}
        required
      />
      <Field
        name="area-desc-en"
        label={t("admin.areas.descEn")}
        value={draft.descEn}
        onChange={(e) => set("descEn", e.target.value)}
        required
      />
      <Field
        name="area-protection"
        label={t("admin.areas.protection")}
        value={draft.protectionCategory}
        onChange={(e) => set("protectionCategory", e.target.value)}
        required
      />
      <Field
        name="area-country"
        label={t("admin.areas.country")}
        hint={t("admin.areas.countryHint")}
        value={draft.countryCode}
        onChange={(e) => set("countryCode", e.target.value)}
        maxLength={2}
        required
      />
      <Field
        name="area-km2"
        type="number"
        step="any"
        min={0}
        label={t("admin.areas.areaKm2")}
        hint={t("admin.areas.optional")}
        value={draft.areaKm2}
        onChange={(e) => set("areaKm2", e.target.value)}
      />
      <div className="hidden sm:block" aria-hidden="true" />
      <Field
        name="area-lat"
        type="number"
        step="any"
        min={-90}
        max={90}
        label={t("admin.places.lat")}
        hint={t("admin.areas.locationHint")}
        value={draft.lat}
        onChange={(e) => set("lat", e.target.value)}
      />
      <Field
        name="area-lng"
        type="number"
        step="any"
        min={-180}
        max={180}
        label={t("admin.places.lng")}
        value={draft.lng}
        onChange={(e) => set("lng", e.target.value)}
      />
      <Field
        name="area-source-name"
        label={t("admin.sourceName")}
        value={draft.sourceName}
        onChange={(e) => set("sourceName", e.target.value)}
        required
      />
      <Field
        name="area-source-url"
        type="url"
        label={t("admin.sourceUrl")}
        value={draft.sourceUrl}
        onChange={(e) => set("sourceUrl", e.target.value)}
        required
      />
      <Field
        name="area-source-license"
        label={t("admin.sourceLicense")}
        value={draft.sourceLicense}
        onChange={(e) => set("sourceLicense", e.target.value)}
        required
      />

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
