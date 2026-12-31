import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { challengeFixture, summaryFixture } from "../features/challenges/fixtures";
import i18n from "../i18n";
import { useAuthStore } from "../lib/auth-store";
import { ChallengesPage } from "./ChallengesPage";

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

const checkInResult = {
  challengeId: challengeFixture.id,
  progressDays: 2,
  completed: false,
  alreadyChecked: false,
  pointsEarned: 0,
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <ChallengesPage />
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

/** Responde según la ruta; el registro devuelve el resultado indicado. */
function stubApi(checkIn: unknown = checkInResult) {
  vi.stubGlobal(
    "fetch",
    vi.fn((input: string, init?: RequestInit) => {
      if (input.endsWith("/checkins") && init?.method === "POST") {
        return Promise.resolve(json(checkIn));
      }
      if (input.endsWith("/challenges/summary")) return Promise.resolve(json(summaryFixture));
      if (input.startsWith("/api/challenges")) {
        return Promise.resolve(json({ challenges: [challengeFixture] }));
      }
      return Promise.resolve(new Response(null, { status: 500 }));
    }),
  );
}

describe("ChallengesPage", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(() => {
    useAuthStore.setState({ status: "anonymous", user: null, accessToken: null });
    stubApi();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sin sesión muestra el progreso, invita a entrar y no ofrece registrar", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", { name: challengeFixture.title.es }),
    ).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: /Progreso de Moverte sin coche/ });
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar).toHaveAttribute("aria-valuemax", "3");
    expect(screen.getByText("1 de 3 días")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Inicia sesión para registrar tus días." }),
    ).toHaveAttribute("href", "/entrar");
    expect(screen.queryByRole("button", { name: "Hoy lo hice" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Tu progreso" })).not.toBeInTheDocument();
  });

  it("con sesión muestra el resumen y registra el día de hoy", async () => {
    const user = userEvent.setup();
    useAuthStore.setState({ status: "authenticated", user: null, accessToken: "token" });
    renderPage();

    const summary = await screen.findByRole("region", { name: "Tu progreso" });
    expect(within(summary).getByText("Racha actual")).toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "Hoy lo hice" }));
    expect(await screen.findByText("Día registrado.")).toBeInTheDocument();

    const post = vi.mocked(fetch).mock.calls.find(([, init]) => init?.method === "POST");
    expect(post?.[0]).toBe(`/api/challenges/${challengeFixture.id}/checkins`);
  });

  it("explica cuando el día ya estaba registrado", async () => {
    const user = userEvent.setup();
    useAuthStore.setState({ status: "authenticated", user: null, accessToken: "token" });
    stubApi({ ...checkInResult, alreadyChecked: true, progressDays: 1 });
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Hoy lo hice" }));
    expect(
      await screen.findByText("Hoy ya estaba registrado: no se cuenta dos veces."),
    ).toBeInTheDocument();
  });

  it("avisa de los puntos cuando el registro completa el reto", async () => {
    const user = userEvent.setup();
    useAuthStore.setState({ status: "authenticated", user: null, accessToken: "token" });
    stubApi({ ...checkInResult, completed: true, progressDays: 3, pointsEarned: 10 });
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Hoy lo hice" }));
    expect(await screen.findByText("¡Reto completado! Ganaste 10 puntos.")).toBeInTheDocument();
  });
});
