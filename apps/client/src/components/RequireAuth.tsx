import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation } from "react-router";
import { useAuthStore } from "../lib/auth-store";

/** Protege rutas privadas. Mientras se restaura la sesión muestra un estado de carga. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();
  const { t } = useTranslation();

  if (status === "loading") {
    return <p role="status">{t("status.loading")}</p>;
  }
  if (status === "anonymous") {
    return <Navigate to="/entrar" replace state={{ from: location.pathname }} />;
  }
  return children;
}
