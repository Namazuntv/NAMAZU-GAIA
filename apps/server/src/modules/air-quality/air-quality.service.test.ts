import { describe, expect, it, vi } from "vitest";
import type { AirQualityReading } from "@namazu/shared";
import {
  AirQualityService,
  roundCoordinate,
  unconfiguredAirQualitySource,
  type AirQualitySource,
} from "./air-quality.service.js";

const reading: AirQualityReading = {
  parameter: "pm25",
  value: 12.4,
  unit: "µg/m³",
  measuredAt: "2026-06-10T12:00:00.000Z",
  station: "Estación de prueba",
};

/** Fuente de prueba. Se devuelve el mock aparte para contar llamadas sin referenciar métodos sueltos. */
function fakeSource(result: AirQualityReading | null = reading) {
  const latestPm25 = vi.fn(() => Promise.resolve(result));
  const source: AirQualitySource = { configured: true, latestPm25 };
  return { source, latestPm25 };
}

describe("fuente sin configurar", () => {
  it("responde no disponible sin consultar ninguna fuente externa", async () => {
    const service = new AirQualityService(unconfiguredAirQualitySource);
    expect(await service.latest({ lat: 19.4, lng: -99.1 })).toEqual({
      available: false,
      reading: null,
    });
  });
});

describe("AirQualityService", () => {
  it("redondea las coordenadas antes de consultar la fuente", async () => {
    const { source, latestPm25 } = fakeSource();
    const service = new AirQualityService(source);
    await service.latest({ lat: 19.43267, lng: -99.13321 });
    expect(latestPm25).toHaveBeenCalledWith({ lat: 19.43, lng: -99.13 });
  });

  it("reutiliza la respuesta dentro del tiempo de caché", async () => {
    const { source, latestPm25 } = fakeSource();
    let clock = 0;
    const service = new AirQualityService(source, { ttlMs: 1000, now: () => clock });

    const first = await service.latest({ lat: 10, lng: 10 });
    clock = 500;
    const second = await service.latest({ lat: 10.001, lng: 9.999 });

    expect(second).toEqual(first);
    expect(latestPm25).toHaveBeenCalledTimes(1);
  });

  it("vuelve a consultar cuando la caché caduca", async () => {
    const { source, latestPm25 } = fakeSource();
    let clock = 0;
    const service = new AirQualityService(source, { ttlMs: 1000, now: () => clock });

    await service.latest({ lat: 10, lng: 10 });
    clock = 1000;
    await service.latest({ lat: 10, lng: 10 });

    expect(latestPm25).toHaveBeenCalledTimes(2);
  });

  it("devuelve available con reading nulo cuando no hay estación cercana", async () => {
    const { source } = fakeSource(null);
    const service = new AirQualityService(source);
    expect(await service.latest({ lat: 0, lng: 0 })).toEqual({ available: true, reading: null });
  });

  it("no crece sin límite: descarta la entrada más antigua al llegar al máximo", async () => {
    const { source, latestPm25 } = fakeSource();
    const service = new AirQualityService(source);
    for (let i = 0; i <= 1000; i += 1) {
      await service.latest({ lat: i / 100, lng: 0 });
    }
    // La primera coordenada ya no está en caché: se vuelve a consultar.
    await service.latest({ lat: 0, lng: 0 });
    expect(latestPm25).toHaveBeenCalledTimes(1002);
  });
});

describe("roundCoordinate", () => {
  it("redondea a dos decimales", () => {
    expect(roundCoordinate(19.4326)).toBe(19.43);
    expect(roundCoordinate(-99.1332)).toBe(-99.13);
  });
});
