import type { AirQualityReading, AirQualityResponse, GeoPoint } from "@namazu/shared";

/** Fuente de datos de calidad del aire. Cada proveedor (OpenAQ, WAQI…) implementa esta interfaz. */
export interface AirQualitySource {
  /** false si falta la configuración del proveedor (por ejemplo, la clave de API). */
  readonly configured: boolean;
  latestPm25(point: GeoPoint): Promise<AirQualityReading | null>;
}

/** Fuente vacía: se usa hasta que haya proveedor y clave. No hace ninguna petición externa. */
export const unconfiguredAirQualitySource: AirQualitySource = {
  configured: false,
  latestPm25: () => Promise.resolve(null),
};

/** Redondeo a ~1 km: reduce la precisión que sale del servidor y agrupa consultas parecidas en caché. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 100) / 100;
}

interface CacheEntry {
  expiresAt: number;
  response: AirQualityResponse;
}

const MAX_CACHE_ENTRIES = 1000;

export interface AirQualityServiceOptions {
  ttlMs?: number;
  now?: () => number;
}

export class AirQualityService {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly ttlMs: number;
  private readonly now: () => number;

  constructor(
    private readonly source: AirQualitySource,
    options: AirQualityServiceOptions = {},
  ) {
    this.ttlMs = options.ttlMs ?? 15 * 60 * 1000;
    this.now = options.now ?? (() => Date.now());
  }

  /** Lectura más reciente cerca del punto. Las respuestas se guardan en caché para no repetir peticiones. */
  async latest(point: GeoPoint): Promise<AirQualityResponse> {
    if (!this.source.configured) return { available: false, reading: null };

    const rounded: GeoPoint = { lat: roundCoordinate(point.lat), lng: roundCoordinate(point.lng) };
    const key = `${rounded.lat},${rounded.lng}`;
    const hit = this.cache.get(key);
    if (hit && hit.expiresAt > this.now()) return hit.response;

    const reading = await this.source.latestPm25(rounded);
    const response: AirQualityResponse = { available: true, reading };
    this.remember(key, response);
    return response;
  }

  /** Caché acotada: al llegar al máximo se descarta la entrada más antigua. */
  private remember(key: string, response: AirQualityResponse): void {
    this.cache.delete(key);
    if (this.cache.size >= MAX_CACHE_ENTRIES) {
      const oldest = this.cache.keys().next();
      if (!oldest.done) this.cache.delete(oldest.value);
    }
    this.cache.set(key, { expiresAt: this.now() + this.ttlMs, response });
  }
}
