import { useTranslation } from "react-i18next";
import { Link, Outlet, useNavigate } from "react-router";
import { SUPPORTED_LOCALES, type Locale } from "@namazu/shared";
import { logout } from "../features/auth/api";
import { useAuthStore } from "../lib/auth-store";
import { useTheme } from "../theme/ThemeProvider";
import { Button } from "./ui/Button";

export function AppLayout() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const currentLocale = (i18n.resolvedLanguage ?? "es") as Locale;

  async function onLogout() {
    await logout().catch(() => undefined);
    void navigate("/", { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        {t("nav.home")}
      </a>

      <header className="border-b border-line bg-surface">
        <nav
          aria-label="Principal"
          className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3"
        >
          <Link to="/" className="font-display text-lg font-semibold text-bosque dark:text-menta">
            {t("app.name")}
          </Link>
          <ul className="flex flex-wrap items-center gap-4 text-sm text-fg-muted">
            <li>
              <Link className="hover:text-fg" to="/">
                {t("nav.home")}
              </Link>
            </li>
            <li>
              <Link className="hover:text-fg" to="/calculadora">
                {t("nav.calculator")}
              </Link>
            </li>
            <li>
              <Link className="hover:text-fg" to="/biblioteca">
                {t("nav.library")}
              </Link>
            </li>
            <li>
              <Link className="hover:text-fg" to="/retos">
                {t("nav.challenges")}
              </Link>
            </li>
            <li>
              <Link className="hover:text-fg" to="/mapa">
                {t("nav.map")}
              </Link>
            </li>
            {status === "authenticated" ? (
              <>
                <li>
                  <Link className="hover:text-fg" to="/historial">
                    {t("nav.history")}
                  </Link>
                </li>
                {user?.role === "admin" && (
                  <li>
                    <Link className="hover:text-fg" to="/admin">
                      {t("nav.admin")}
                    </Link>
                  </li>
                )}
                <li>
                  <Link className="hover:text-fg" to="/perfil">
                    {t("nav.profile")}
                  </Link>
                </li>
                <li>
                  <Button variant="ghost" className="px-2 py-1" onClick={() => void onLogout()}>
                    {t("nav.logout")}
                  </Button>
                </li>
              </>
            ) : (
              status === "anonymous" && (
                <li>
                  <Link className="hover:text-fg" to="/entrar">
                    {t("nav.login")}
                  </Link>
                </li>
              )
            )}
          </ul>

          <div className="ml-auto flex items-center gap-2">
            <label className="sr-only" htmlFor="selector-idioma">
              {t("nav.language")}
            </label>
            <select
              id="selector-idioma"
              className="rounded-lg border border-line bg-surface px-2 py-1 text-sm text-fg"
              value={currentLocale}
              onChange={(e) => void i18n.changeLanguage(e.target.value)}
            >
              {SUPPORTED_LOCALES.map((locale) => (
                <option key={locale} value={locale}>
                  {locale.toUpperCase()}
                </option>
              ))}
            </select>

            <Button
              variant="secondary"
              aria-pressed={theme === "dark"}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? t("nav.themeLight") : t("nav.themeDark")}
            </Button>
          </div>
        </nav>
      </header>

      <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface">
        <nav
          aria-label={t("legal.navLabel")}
          className="mx-auto flex max-w-6xl flex-wrap gap-4 px-4 py-4 text-sm text-fg-muted"
        >
          <Link className="hover:text-fg" to="/privacidad">
            {t("legal.privacyLink")}
          </Link>
          <Link className="hover:text-fg" to="/terminos">
            {t("legal.termsLink")}
          </Link>
        </nav>
      </footer>
    </div>
  );
}
