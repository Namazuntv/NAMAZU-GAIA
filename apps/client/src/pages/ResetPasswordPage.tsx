import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Field } from "../components/forms/Field";
import { resetPassword } from "../features/auth/api";
import { validatePassword } from "../features/auth/validation";
import { errorMessage } from "../lib/errors";

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [confirmError, setConfirmError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pwd = validatePassword(password);
    const mismatch = confirm !== password ? "validation.passwordMismatch" : undefined;
    setPasswordError(pwd);
    setConfirmError(mismatch);
    setServerError(null);
    if (pwd || mismatch) return;

    setPending(true);
    try {
      await resetPassword({ token, password });
      setDone(true);
    } catch (err) {
      setServerError(errorMessage(err, t));
    } finally {
      setPending(false);
    }
  }

  if (!token) {
    return (
      <section className="mx-auto max-w-md">
        <Alert tone="error">{t("auth.reset.invalidLink")}</Alert>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md">
      <Card>
        <h1 className="mb-6 font-display text-3xl font-semibold text-bosque dark:text-menta">
          {t("auth.reset.title")}
        </h1>

        {done ? (
          <div className="flex flex-col gap-4">
            <Alert tone="success">{t("auth.reset.done")}</Alert>
            <Link className="font-medium underline" to="/entrar">
              {t("auth.reset.goLogin")}
            </Link>
          </div>
        ) : (
          <form noValidate onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
            <Field
              label={t("auth.labels.newPassword")}
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={passwordError ? t(passwordError) : undefined}
            />
            <Field
              label={t("auth.reset.confirm")}
              name="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              error={confirmError ? t(confirmError) : undefined}
            />
            {serverError && <Alert tone="error">{serverError}</Alert>}
            <Button type="submit" disabled={pending}>
              {t("auth.reset.submit")}
            </Button>
          </form>
        )}
      </Card>
    </section>
  );
}
