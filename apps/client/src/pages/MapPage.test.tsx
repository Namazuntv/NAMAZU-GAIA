import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import L from "leaflet";
import type { LibraryEntry, Place } from "@namazu/shared";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { areaFixture } from "../features/library/fixtures";
import i18n from "../i18n";
import { MapPage } from "./MapPage";

// jsdom no tiene dimensiones de diseño: se simula la API de Leaflet que usa la página.
vi.mock("leaflet", () => {
  const layer = () => {
    const l: Record<string, unknown> = {};
    l.addTo = vi.fn(() => l);
    l.clearLayers = vi.fn();
    return l;
  };
  return {
    default: {
      map: vi.fn(() => ({ remove: vi.fn() })),
      tileLayer: vi.fn(() => layer()),
      layerGroup: vi.fn(() => layer()),
      circleMarker: vi.fn(() => {
        const marker: Record<string, unknown> = {};
        marker.bindPopup = vi.fn(() => marker);
        marker.addTo = vi.fn(() => marker);
        return marker;
      }),
    },
  };
});

const locatedArea: LibraryEntry = {
  kind: "natural-area",
  id: "a2",
  source: { name: "Fuente de prueba", url: "https://example.org/area", license: "CC BY 4.0" },
  reviewedAt: null,
  name: { es: "Reserva de prueba", en: "Test reserve" },
  description: { es: "Área de prueba.", en: "Test area." },
  protectionCategory: "II",
  countryCode: "MX",
  areaKm2: 1234.5,
  location: { lat: 19.43, lng: -99.13 },
};

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

const placeFixture: Place = {
  id: "p1",
  name: "Punto limpio de prueba",
  category: "recycling",
  address: "Calle de prueba 1",
  location: { lat: 40.42, lng: -3.7 },
  source: {
    name: "Ayuntamiento de prueba",
    url: "https://example.org/puntos",
    license: "CC BY 4.0",
  },
  published: true,
};

/** Responde las áreas a su petición y los lugares a /api/places, como en la API real. */
function routedFetch(areas: unknown, places: Place[] = []) {
  return vi.fn((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    return Promise.resolve(json(url.includes("/api/places") ? { places } : areas));
  });
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <MapPage />
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe("MapPage", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("es");
  });

  beforeEach(() => {
    vi.mocked(L.circleMarker).mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sin áreas con ubicación lo explica y avisa de que el fondo no está configurado", async () => {
    vi.stubGlobal("fetch", routedFetch({ entries: [areaFixture], hasMore: false }));
    renderPage();

    expect(
      await screen.findByText("Aún no hay áreas naturales publicadas con ubicación."),
    ).toBeInTheDocument();
    expect(screen.getByText(/El fondo del mapa no está configurado/)).toBeInTheDocument();
    expect(L.circleMarker).not.toHaveBeenCalled();
  });

  it("marca en el mapa solo las áreas con ubicación y las lista en texto", async () => {
    vi.stubGlobal("fetch", routedFetch({ entries: [locatedArea, areaFixture], hasMore: false }));
    renderPage();

    expect(await screen.findByRole("heading", { name: "Áreas en el mapa" })).toBeInTheDocument();
    expect(L.circleMarker).toHaveBeenCalledTimes(1);
    expect(L.circleMarker).toHaveBeenCalledWith([19.43, -99.13], expect.any(Object));
    expect(screen.getByText("Reserva de prueba")).toBeInTheDocument();
    expect(screen.getByText("(19.43, -99.13)")).toBeInTheDocument();
  });

  it("muestra los lugares publicados en una capa propia y en la lista con su categoría", async () => {
    vi.stubGlobal("fetch", routedFetch({ entries: [], hasMore: false }, [placeFixture]));
    renderPage();

    expect(await screen.findByRole("heading", { name: "Lugares publicados" })).toBeInTheDocument();
    expect(L.circleMarker).toHaveBeenCalledTimes(1);
    expect(L.circleMarker).toHaveBeenCalledWith([40.42, -3.7], expect.any(Object));
    expect(screen.getByText("Punto limpio de prueba")).toBeInTheDocument();
    expect(screen.getByText("Punto de reciclaje")).toBeInTheDocument();
  });
});
