import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Field } from "../components/forms/Field";
import { login } from "../features/auth/api";
import { validateEmail, validateRequired, type FieldErrors } from "../features/auth/validation";
import { errorMessage } from "../lib/errors";
import { useSlowNotice } from "../lib/use-slow-notice";

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/perfil";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const slow = useSlowNotice(pending);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors: FieldErrors = {
      email: validateEmail(email),
      password: validateRequired(password),
    };
    setFieldErrors(errors);
    setServerError(null);
    if (Object.values(errors).some(Boolean)) return;

    setPending(true);
    try {
      await login({ email: email.trim(), password });
      void navigate(from, { replace: true });
    } catch (err) {
      setServerError(errorMessage(err, t));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mx-auto max-w-md">
      <Card>
        <h1 className="mb-6 font-display text-3xl font-semibold text-bosque dark:text-menta">
          {t("auth.login.title")}
        </h1>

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
          <Field
            label={t("auth.labels.password")}
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password ? t(fieldErrors.password) : undefined}
          />

          {serverError && <Alert tone="error">{serverError}</Alert>}
          {slow && <Alert>{t("status.waking")}</Alert>}

          <Button type="submit" disabled={pending}>
            {pending ? t("status.loading") : t("auth.login.submit")}
          </Button>
        </form>

        <div className="mt-6 flex flex-col gap-2 text-sm text-fg-muted">
          <Link className="underline hover:text-fg" to="/recuperar">
            {t("auth.login.forgot")}
          </Link>
          <p>
            {t("auth.login.noAccount")}{" "}
            <Link className="font-medium underline hover:text-fg" to="/registro">
              {t("auth.login.register")}
            </Link>
          </p>
        </div>
      </Card>
    </section>
  );
}
