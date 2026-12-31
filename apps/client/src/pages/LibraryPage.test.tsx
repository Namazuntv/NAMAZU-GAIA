import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { catalogFixture } from "../features/carbon/fixtures";
import { speciesFixture } from "../features/library/fixtures";
import i18n from "../i18n";
import { LibraryPage } from "./LibraryPage";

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
        <MemoryRouter>
          <LibraryPage />
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

function requestedUrls(): string[] {
  return (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map((call) =>
    String((call as unknown[])[0]),
  );
}

describe("LibraryPage", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string) => {
        if (input.startsWith("/api/library")) {
          return Promise.resolve(json({ entries: [], hasMore: false }));
        }
        if (input.endsWith("/carbon/catalog")) return Promise.resolve(json(catalogFixture));
        return Promise.resolve(new Response(null, { status: 500 }));
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sin fichas publicadas explica por qué la lista está vacía", async () => {
    renderPage();
    expect(
      await screen.findByText(/Aún no hay fichas publicadas en esta categoría/),
    ).toBeInTheDocument();
  });

  it("muestra una ficha con su fuente y su licencia", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string) => {
        if (input.startsWith("/api/library")) {
          return Promise.resolve(json({ entries: [speciesFixture], hasMore: false }));
        }
        return Promise.resolve(json(catalogFixture));
      }),
    );
    renderPage();

    expect(await screen.findByRole("heading", { name: "Lynx rufus" })).toBeInTheDocument();
    expect(screen.getByText(/CC BY 4\.0/)).toBeInTheDocument();
    expect(screen.getByText(/pendiente de verificación/)).toBeInTheDocument();
  });

  it("busca con el texto escrito, después de la espera de tecleo", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(/Aún no hay fichas/);

    await user.type(screen.getByRole("searchbox", { name: "Buscar" }), "lynx");

    await waitFor(() => {
      expect(requestedUrls().some((url) => url.includes("q=lynx"))).toBe(true);
    });
  });

  it("muestra el filtro de país solo para áreas naturales", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.queryByLabelText("País")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Áreas naturales" }));
    expect(await screen.findByLabelText("País")).toBeInTheDocument();
  });
});
