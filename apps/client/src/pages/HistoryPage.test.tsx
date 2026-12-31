import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { entryFixture } from "../features/carbon/fixtures";
import i18n from "../i18n";
import { useAuthStore } from "../lib/auth-store";
import { ThemeProvider } from "../theme/ThemeProvider";
import { HistoryPage } from "./HistoryPage";

function json(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <MemoryRouter>
            <HistoryPage />
          </MemoryRouter>
        </ThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

const entries = [
  entryFixture({ id: "e1", period: "2026-04", totalKgCo2e: 10 }),
  entryFixture({ id: "e2", period: "2026-04", totalKgCo2e: 5 }),
  entryFixture({ id: "e3", period: "2026-05", totalKgCo2e: 3 }),
];

describe("HistoryPage", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(() => {
    // Recharts mide su contenedor con ResizeObserver, que jsdom no implementa.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    useAuthStore.setState({ status: "authenticated", user: null, accessToken: "tok" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("muestra la tabla de totales mensuales con las sumas por mes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(json(200, { entries }))),
    );
    renderPage();

    const monthly = await screen.findByRole("table", {
      name: "Total estimado por mes, en kg CO₂e",
    });
    const rows = within(monthly).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText("2026-04")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("15 kg CO₂e")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("2")).toBeInTheDocument();
  });

  it("sin cálculos guardados muestra el estado vacío con enlace a la calculadora", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(json(200, { entries: [] }))),
    );
    renderPage();
    expect(await screen.findByText("Aún no tienes cálculos guardados.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a la calculadora" })).toHaveAttribute(
      "href",
      "/calculadora",
    );
  });

  it("borra un cálculo con su botón accesible", async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      Promise.resolve(
        init?.method === "DELETE" ? new Response(null, { status: 204 }) : json(200, { entries }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Borrar cálculo de 2026-05" }));

    await waitFor(() => {
      const deleteCall = (fetchMock.mock.calls as unknown as [string, RequestInit?][]).find(
        ([, init]) => init?.method === "DELETE",
      );
      expect(deleteCall?.[0]).toBe("/api/carbon/entries/e3");
    });
  });

  it("muestra un error con reintento si la carga falla", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(json(500, { error: { code: "INTERNAL", message: "x" } }))),
    );
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Error del servidor");
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });
});
