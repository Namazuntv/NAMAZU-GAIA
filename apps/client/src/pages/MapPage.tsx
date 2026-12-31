import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LibraryEntry } from "@namazu/shared";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { localeOf, localized } from "../features/carbon/model";
import { listLibrary } from "../features/library/api";
import { listPlaces } from "../features/places/api";
import { errorMessage } from "../lib/errors";

const PAGE_SIZE = 50;

/** URL de las teselas del proveedor elegido (ver docs/mapa-y-datos-ambientales.md). Sin valor, el mapa no muestra fondo. */
const TILE_URL = (import.meta.env as { VITE_TILE_URL?: string }).VITE_TILE_URL;
const TILE_ATTRIBUTION = (import.meta.env as { VITE_TILE_ATTRIBUTION?: string })
  .VITE_TILE_ATTRIBUTION;

type LocatedArea = LibraryEntry & {
  kind: "natural-area";
  location: { lat: number; lng: number };
};

function isLocated(entry: LibraryEntry): entry is LocatedArea {
  return entry.kind === "natural-area" && entry.location !== undefined && entry.location !== null;
}

export function MapPage() {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.resolvedLanguage);
  const containerRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const placesLayerRef = useRef<L.LayerGroup | null>(null);

  // Las áreas se piden en páginas; el mapa necesita todas las que tengan ubicación.
  const areas = useInfiniteQuery({
    queryKey: ["library", "natural-area", "map"],
    queryFn: ({ pageParam }) =>
      listLibrary({ kind: "natural-area", offset: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      last.hasMore ? pages.reduce((total, page) => total + page.entries.length, 0) : undefined,
  });

  const located = useMemo(
    () => (areas.data?.pages.flatMap((page) => page.entries) ?? []).filter(isLocated),
    [areas.data],
  );

  // Lugares publicados: lectura pública, sin sesión.
  const places = useQuery({ queryKey: ["places"], queryFn: listPlaces });

  // El mapa se crea una vez y se destruye al salir de la página.
  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, { center: [20, 0], zoom: 2 });
    if (TILE_URL) {
      L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 18 }).addTo(map);
    }
    layerRef.current = L.layerGroup().addTo(map);
    placesLayerRef.current = L.layerGroup().addTo(map);
    return () => {
      layerRef.current = null;
      placesLayerRef.current = null;
      map.remove();
    };
  }, []);

  // Marcadores de las áreas con ubicación. El texto del popup va como nodo de texto, nunca como HTML.
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    for (const area of located) {
      const popup = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = localized(area.name, locale);
      popup.append(name);
      L.circleMarker([area.location.lat, area.location.lng], {
        radius: 8,
        color: "#1f5130",
        fillColor: "#3f8f5b",
        fillOpacity: 0.8,
      })
        .bindPopup(popup)
        .addTo(layer);
    }
  }, [located, locale]);

  // Lugares: marcador de otro color y la fuente citada en el popup, como texto.
  useEffect(() => {
    const layer = placesLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    for (const place of places.data ?? []) {
      const popup = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = place.name;
      popup.append(name);
      if (place.address) {
        const address = document.createElement("div");
        address.textContent = place.address;
        popup.append(address);
      }
      const source = document.createElement("div");
      source.textContent = t("map.placeSource", { name: place.source.name });
      popup.append(source);
      L.circleMarker([place.location.lat, place.location.lng], {
        radius: 6,
        color: "#7a4e12",
        fillColor: "#d9a441",
        fillOpacity: 0.9,
      })
        .bindPopup(popup)
        .addTo(layer);
    }
  }, [places.data, t]);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-semibold text-bosque dark:text-menta">
          {t("map.title")}
        </h1>
        <p className="max-w-2xl text-fg-muted">{t("map.intro")}</p>
      </header>

      <Alert tone="info">{t("map.pending")}</Alert>
      {!TILE_URL && <Alert tone="info">{t("map.noTiles")}</Alert>}

      {areas.isError && (
        <Alert tone="error">
          <div className="flex flex-wrap items-center gap-3">
            <span>{errorMessage(areas.error, t)}</span>
            <Button variant="secondary" onClick={() => void areas.refetch()}>
              {t("status.retry")}
            </Button>
          </div>
        </Alert>
      )}

      <div
        ref={containerRef}
        role="region"
        aria-label={t("map.mapLabel")}
        className="h-[420px] w-full overflow-hidden rounded-lg border border-line"
      />

      {areas.isSuccess && located.length === 0 && <Alert tone="info">{t("map.empty")}</Alert>}

      {located.length > 0 && (
        <section aria-label={t("map.listTitle")} className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t("map.listTitle")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {located.map((area) => (
              <li key={area.id} className="text-sm">
                <span className="font-medium">{localized(area.name, locale)}</span>{" "}
                <span className="text-fg-muted tabular-nums">
                  ({area.location.lat.toFixed(2)}, {area.location.lng.toFixed(2)})
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {places.isError && <Alert tone="error">{errorMessage(places.error, t)}</Alert>}

      {(places.data?.length ?? 0) > 0 && (
        <section aria-label={t("map.places")} className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t("map.places")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {(places.data ?? []).map((place) => (
              <li key={place.id} className="text-sm">
                <span className="font-medium">{place.name}</span>{" "}
                <span className="text-fg-muted">
                  {t(`admin.places.categories.${place.category}`)}
                </span>{" "}
                <span className="text-fg-muted tabular-nums">
                  ({place.location.lat.toFixed(2)}, {place.location.lng.toFixed(2)})
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {areas.hasNextPage && (
        <div>
          <Button
            variant="secondary"
            disabled={areas.isFetchingNextPage}
            onClick={() => void areas.fetchNextPage()}
          >
            {t("library.loadMore")}
          </Button>
        </div>
      )}
    </div>
  );
}
