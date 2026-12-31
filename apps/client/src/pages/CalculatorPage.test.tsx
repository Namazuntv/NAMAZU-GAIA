import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { catalogFixture, resultFixture } from "../features/carbon/fixtures";
import i18n from "../i18n";
import { useAuthStore } from "../lib/auth-store";
import { ThemeProvider } from "../theme/ThemeProvider";
import { CalculatorPage } from "./CalculatorPage";

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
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
            <CalculatorPage />
          </MemoryRouter>
        </ThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe("CalculatorPage", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(() => {
    useAuthStore.setState({ status: "anonymous", user: null, accessToken: null });
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string) => {
        const url = String(input);
        if (url.endsWith("/carbon/catalog")) return Promise.resolve(json(catalogFixture));
        if (url.endsWith("/carbon/calculate")) {
          return Promise.resolve(json(resultFixture({ usedGlobalFactors: true })));
        }
        return Promise.resolve(new Response(null, { status: 500 }));
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("muestra los campos del catálogo por categoría", async () => {
    renderPage();
    expect(await screen.findByLabelText(/Gasolina \(km\)/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Transporte" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("calcula en vivo tras escribir y avisa del promedio global", async () => {
    const user = userEvent.setup();
    renderPage();
    const field = await screen.findByLabelText(/Gasolina \(km\)/);
    await user.type(field, "100");

    expect(await screen.findByText(/Algún factor usa el promedio global/)).toBeInTheDocument();
    expect(screen.getAllByText("16,5").length).toBeGreaterThan(0);

    const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as unknown as [
      string,
      RequestInit,
    ][];
    const calc = calls.find(([url]) => String(url).endsWith("/carbon/calculate"));
    expect(JSON.parse(calc?.[1].body as string)).toMatchObject({ carPetrolKm: 100 });
  });

  it("marca un valor negativo y no calcula con él", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(await screen.findByLabelText(/Gasolina \(km\)/), "-5");
    expect(
      await screen.findByText("Usa un número positivo dentro del límite."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Revisa los campos marcados/)).toBeInTheDocument();
    const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as unknown as [
      string,
    ][];
    expect(calls.some(([url]) => String(url).endsWith("/carbon/calculate"))).toBe(false);
  });

  it("sin sesión invita a entrar y no ofrece guardar", async () => {
    renderPage();
    expect(await screen.findByText(/Inicia sesión para guardar/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Guardar cálculo" })).not.toBeInTheDocument();
  });

  it("con sesión permite guardar cuando hay cantidades", async () => {
    useAuthStore.setState({
      status: "authenticated",
      accessToken: "tok",
      user: {
        id: "u1",
        name: "Ana",
        email: "ana@example.com",
        role: "user",
        countryCode: "MX",
        preferences: { locale: "es", theme: "light" },
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    });
    const user = userEvent.setup();
    renderPage();
    const save = await screen.findByRole("button", { name: "Guardar cálculo" });
    expect(save).toBeDisabled();

    await user.type(await screen.findByLabelText(/Gasolina \(km\)/), "10");
    await waitFor(() => expect(save).toBeEnabled());
  });

  it("usa el país del perfil como valor inicial del selector", async () => {
    useAuthStore.setState({
      status: "authenticated",
      accessToken: "tok",
      user: {
        id: "u1",
        name: "Ana",
        email: "ana@example.com",
        role: "user",
        countryCode: "ES",
        preferences: { locale: "es", theme: "light" },
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    });
    renderPage();
    const select = await screen.findByLabelText("País para los factores");
    expect(select).toHaveValue("ES");
  });
});
