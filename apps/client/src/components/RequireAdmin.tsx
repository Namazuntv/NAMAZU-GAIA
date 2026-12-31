import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../lib/auth-store";
import { Alert } from "./ui/Alert";
import { RequireAuth } from "./RequireAuth";

/** Solo muestra la página a cuentas con rol de administración. La API lo vuelve a comprobar en cada petición. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AdminOnly>{children}</AdminOnly>
    </RequireAuth>
  );
}

function AdminOnly({ children }: { children: ReactNode }) {
  const role = useAuthStore((s) => s.user?.role);
  const { t } = useTranslation();
  if (role !== "admin") return <Alert tone="error">{t("admin.forbidden")}</Alert>;
  return children;
}
