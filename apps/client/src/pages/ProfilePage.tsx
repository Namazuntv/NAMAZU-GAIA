import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  SUPPORTED_LOCALES,
  THEMES,
  type Locale,
  type PublicUser,
  type Theme,
} from "@namazu/shared";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Field } from "../components/forms/Field";
import {
  deleteAccount,
  downloadAccountData,
  getProfile,
  updateProfile,
} from "../features/profile/api";
import { validateCountry, validateName, type FieldErrors } from "../features/auth/validation";
import { getCatalog } from "../features/carbon/api";
import { localeOf, localized } from "../features/carbon/model";
import { useTheme } from "../theme/ThemeProvider";
import { useAuthStore } from "../lib/auth-store";
import { errorMessage } from "../lib/errors";

export function ProfilePage() {
  const { t } = useTranslation();
  const storeUser = useAuthStore((s) => s.user);
  const query = useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
    initialData: storeUser ?? undefined,
  });

  if (query.isError) {
    return (
      <Alert tone="error">
        <div className="flex flex-wrap items-center gap-3">
          <span>{t("status.error")}</span>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            {t("status.retry")}
          </Button>
        </div>
      </Alert>
    );
  }
  if (!query.data) return <p role="status">{t("status.loading")}</p>;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-3xl font-semibold text-bosque dark:text-menta">
        {t("profile.title")}
      </h1>
      <ProfileForm user={query.data} />
      <DataSection />
      <DeleteSection />
    </div>
  );
}

function ProfileForm({ user }: { user: PublicUser }) {
  const { t, i18n } = useTranslation();
  const { setTheme } = useTheme();
  const queryClient = useQueryClient();
  const catalogLocale = localeOf(i18n.resolvedLanguage);
  const catalog = useQuery({
    queryKey: ["carbon", "catalog"],
    queryFn: getCatalog,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const countries = catalog.data?.countries ?? [];

  const [name, setName] = useState(user.name);
  const [country, setCountry] = useState(user.countryCode ?? "");
  const [locale, setLocale] = useState<Locale>(user.preferences.locale);
  const [theme, setThemeChoice] = useState<Theme>(user.preferences.theme);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saved, setSaved] = useState(false);

  const mutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (updated) => {
      queryClient.setQueryData(["profile"], updated);
      useAuthStore.setState({ user: updated });
      void i18n.changeLanguage(updated.preferences.locale);
      setTheme(updated.preferences.theme);
      setSaved(true);
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: FieldErrors = {
      name: validateName(name),
      country: validateCountry(country),
    };
    setErrors(next);
    setSaved(false);
    if (Object.values(next).some(Boolean)) return;

    mutation.mutate({
      name: name.trim(),
      countryCode: country.trim() === "" ? null : country.trim().toUpperCase(),
      preferences: { locale, theme },
    });
  }

  return (
    <Card>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-lg font-semibold">{t("profile.account")}</legend>
          <Field
            label={t("auth.labels.name")}
            name="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name ? t(errors.name) : undefined}
          />
          <Field label={t("auth.labels.email")} name="email" value={user.email} readOnly />
          <div className="flex flex-col gap-1">
            <label htmlFor="profile-country" className="text-sm font-medium">
              {t("profile.country")}
            </label>
            <select
              id="profile-country"
              name="country"
              className="rounded-lg border border-line bg-surface px-3 py-2 text-fg"
              value={country}
              aria-invalid={errors.country ? true : undefined}
              aria-describedby="profile-country-hint"
              onChange={(e) => setCountry(e.target.value)}
            >
              <option value="">{t("carbon.noCountry")}</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {localized(c.name, catalogLocale)}
                </option>
              ))}
            </select>
            <p id="profile-country-hint" className="text-xs text-fg-muted">
              {t("profile.countryHint")}
            </p>
            {errors.country && (
              <p className="text-sm font-medium text-tierra">{t(errors.country)}</p>
            )}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-lg font-semibold">{t("profile.preferences")}</legend>
          <div className="flex flex-col gap-1">
            <label htmlFor="pref-locale" className="text-sm font-medium">
              {t("nav.language")}
            </label>
            <select
              id="pref-locale"
              className="rounded-lg border border-line bg-surface px-3 py-2"
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
            >
              {SUPPORTED_LOCALES.map((l) => (
                <option key={l} value={l}>
                  {l === "es" ? "Español" : "English"}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="pref-theme" className="text-sm font-medium">
              {t("nav.theme")}
            </label>
            <select
              id="pref-theme"
              className="rounded-lg border border-line bg-surface px-3 py-2"
              value={theme}
              onChange={(e) => setThemeChoice(e.target.value as Theme)}
            >
              {THEMES.map((th) => (
                <option key={th} value={th}>
                  {th === "light" ? t("nav.themeLight") : t("nav.themeDark")}
                </option>
              ))}
            </select>
          </div>
        </fieldset>

        {mutation.isError && <Alert tone="error">{errorMessage(mutation.error, t)}</Alert>}
        {saved && <Alert tone="success">{t("profile.saved")}</Alert>}

        <div>
          <Button type="submit" disabled={mutation.isPending}>
            {t("profile.save")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function DataSection() {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onExport() {
    setError(null);
    setPending(true);
    try {
      await downloadAccountData();
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <h2 className="mb-2 text-lg font-semibold">{t("profile.data.title")}</h2>
      <p className="mb-4 text-fg-muted">{t("profile.data.description")}</p>
      {error && <Alert tone="error">{error}</Alert>}
      <Button variant="secondary" onClick={() => void onExport()} disabled={pending}>
        {t("profile.data.export")}
      </Button>
    </Card>
  );
}

function DeleteSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => deleteAccount(password),
    onSuccess: () => {
      void navigate("/", { replace: true });
    },
    onError: (err) => {
      setError(errorMessage(err, t));
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password.length === 0) {
      setError(t("validation.required"));
      return;
    }
    mutation.mutate();
  }

  return (
    <Card className="border-tierra">
      <h2 className="mb-2 text-lg font-semibold">{t("profile.delete.title")}</h2>
      <p className="mb-4 text-fg-muted">{t("profile.delete.description")}</p>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field
          label={t("profile.delete.password")}
          name="delete-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={error ?? undefined}
        />
        <div>
          <Button type="submit" variant="secondary" disabled={mutation.isPending}>
            {t("profile.delete.submit")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
