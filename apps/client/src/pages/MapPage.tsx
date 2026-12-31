import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useInfiniteQuery } from "@tanstack/react-query";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LibraryEntry } from "@namazu/shared";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { localeOf, localized } from "../features/carbon/model";
import { listLibrary } from "../features/library/api";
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

  // El mapa se crea una vez y se destruye al salir de la página.
  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, { center: [20, 0], zoom: 2 });
    if (TILE_URL) {
      L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 18 }).addTo(map);
    }
    layerRef.current = L.layerGroup().addTo(map);
    return () => {
      layerRef.current = null;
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
