import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ChallengeAdmin, PublicUser } from "@namazu/shared";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { RequireAdmin } from "../components/RequireAdmin";
import i18n from "../i18n";
import { useAuthStore } from "../lib/auth-store";
import { AdminPage } from "./AdminPage";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const baseUser = {
  name: "Persona de prueba",
  email: "persona@example.org",
  countryCode: null,
  preferences: { locale: "es", theme: "light" },
  createdAt: "2026-01-01T00:00:00.000Z",
} satisfies Partial<PublicUser>;

const adminUser: PublicUser = { ...baseUser, id: "u-admin", role: "admin" };
const regularUser: PublicUser = { ...baseUser, id: "u-regular", role: "user" };

const hiddenChallenge: ChallengeAdmin = {
  id: "c-oculto",
  key: "reto-oculto",
  title: { es: "Reto oculto", en: "Hidden challenge" },
  description: { es: "Descripción oculta.", en: "Hidden description." },
  category: "energy",
  targetDays: 5,
  points: 15,
  active: false,
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <RequireAdmin>
            <AdminPage />
          </RequireAdmin>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe("AdminPage", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(() => {
    useAuthStore.setState({ status: "anonymous", user: null, accessToken: null });
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("a una cuenta sin rol de administración le explica que no tiene acceso y no pide datos", async () => {
    const fetchMock = vi.fn((_input: string) => Promise.resolve(json({ challenges: [] })));
    vi.stubGlobal("fetch", fetchMock);
    useAuthStore.setState({ status: "authenticated", user: regularUser, accessToken: "token" });

    renderPage();

    expect(await screen.findByText("Esta página es solo para administración.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nuevo reto" })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("la administradora ve también los retos inactivos y puede crear uno nuevo", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: string, init?: RequestInit) => {
      if (input === "/api/admin/challenges" && init?.method === "POST") {
        return Promise.resolve(json(hiddenChallenge, 201));
      }
      if (input === "/api/admin/challenges") {
        return Promise.resolve(json({ challenges: [hiddenChallenge] }));
      }
      return Promise.resolve(json({ error: "no existe" }, 404));
    });
    vi.stubGlobal("fetch", fetchMock);
    useAuthStore.setState({ status: "authenticated", user: adminUser, accessToken: "token" });

    renderPage();

    const table = await screen.findByRole("table", { name: "Retos" });
    expect(within(table).getByText("Reto oculto")).toBeInTheDocument();
    expect(within(table).getByText("Inactivo")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Nuevo reto" }));
    const form = screen.getByRole("form", { name: "Formulario de reto" });
    await user.type(within(form).getByLabelText("Clave"), "reto-nuevo");
    await user.type(within(form).getByLabelText("Título (español)"), "Reto nuevo");
    await user.type(within(form).getByLabelText("Título (inglés)"), "New challenge");
    await user.type(within(form).getByLabelText("Descripción (español)"), "Descripción de prueba.");
    await user.type(within(form).getByLabelText("Descripción (inglés)"), "Test description.");
    await user.click(within(form).getByRole("button", { name: "Guardar" }));

    await waitFor(() => {
      expect(screen.queryByRole("form", { name: "Formulario de reto" })).not.toBeInTheDocument();
    });
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
    const raw = post?.[1]?.body;
    if (typeof raw !== "string") throw new Error("La petición de alta no envió un cuerpo JSON");
    const body = JSON.parse(raw) as { key: string; active: boolean };
    expect(body.key).toBe("reto-nuevo");
    expect(body.active).toBe(true);
  });
});
