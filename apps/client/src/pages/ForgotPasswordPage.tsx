import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Field } from "../components/forms/Field";
import { requestPasswordReset } from "../features/auth/api";
import { validateEmail, type FieldErrors } from "../features/auth/validation";
import { errorMessage } from "../lib/errors";

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = validateEmail(email);
    setFieldErrors({ email: error });
    setServerError(null);
    if (error) return;

    setPending(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setServerError(errorMessage(err, t));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mx-auto max-w-md">
      <Card>
        <h1 className="mb-4 font-display text-3xl font-semibold text-bosque dark:text-menta">
          {t("auth.forgot.title")}
        </h1>
        <p className="mb-6 text-fg-muted">{t("auth.forgot.description")}</p>

        {sent ? (
          <Alert tone="success">{t("auth.forgot.sent")}</Alert>
        ) : (
          <form noValidate onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
            <Field
              label={t("auth.labels.email")}
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email ? t(fieldErrors.email) : undefined}
            />
            {serverError && <Alert tone="error">{serverError}</Alert>}
            <Button type="submit" disabled={pending}>
              {t("auth.forgot.submit")}
            </Button>
          </form>
        )}
      </Card>
    </section>
  );
}
