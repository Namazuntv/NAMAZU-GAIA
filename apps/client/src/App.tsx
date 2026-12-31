import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BrowserRouter, Route, Routes } from "react-router";
import { AppLayout } from "./components/AppLayout";
import { RequireAuth } from "./components/RequireAuth";
import { restoreSession } from "./lib/session";
import { CalculatorPage } from "./pages/CalculatorPage";
import { ChallengesPage } from "./pages/ChallengesPage";
import { MapPage } from "./pages/MapPage";
import { AdminPage } from "./pages/AdminPage";
import { RequireAdmin } from "./components/RequireAdmin";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { HistoryPage } from "./pages/HistoryPage";
import { LegalPage } from "./pages/LegalPage";
import { LibraryPage } from "./pages/LibraryPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";

/** Al cargar la app intenta restaurar la sesión con la cookie httpOnly. */
function SessionBootstrap() {
  useEffect(() => {
    void restoreSession();
  }, []);
  return null;
}

function NotFoundPage() {
  const { t } = useTranslation();
  return <p className="text-lg">{t("errors.NOT_FOUND")}</p>;
}

export function App() {
  return (
    <BrowserRouter>
      <SessionBootstrap />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="calculadora" element={<CalculatorPage />} />
          <Route path="biblioteca" element={<LibraryPage />} />
          <Route path="retos" element={<ChallengesPage />} />
          <Route path="mapa" element={<MapPage />} />
          <Route
            path="admin"
            element={
              <RequireAdmin>
                <AdminPage />
              </RequireAdmin>
            }
          />
          <Route path="privacidad" element={<LegalPage page="privacy" />} />
          <Route path="terminos" element={<LegalPage page="terms" />} />
          <Route
            path="historial"
            element={
              <RequireAuth>
                <HistoryPage />
              </RequireAuth>
            }
          />
          <Route path="entrar" element={<LoginPage />} />
          <Route path="registro" element={<RegisterPage />} />
          <Route path="recuperar" element={<ForgotPasswordPage />} />
          <Route path="restablecer" element={<ResetPasswordPage />} />
          <Route
            path="perfil"
            element={
              <RequireAuth>
                <ProfilePage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
