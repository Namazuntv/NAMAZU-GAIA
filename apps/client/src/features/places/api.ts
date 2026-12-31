import { placeListResponseSchema, type Place } from "@namazu/shared";
import { apiRequest } from "../../lib/api";

/** Lugares publicados para el mapa. Lectura pública: no necesita sesión. */
export function listPlaces(): Promise<Place[]> {
  return apiRequest("/places", placeListResponseSchema, { auth: false }).then((d) => d.places);
}
