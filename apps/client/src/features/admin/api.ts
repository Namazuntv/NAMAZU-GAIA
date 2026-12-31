import {
  challengeAdminListResponseSchema,
  challengeAdminSchema,
  naturalAreaAdminListResponseSchema,
  naturalAreaAdminSchema,
  placeListResponseSchema,
  placeSchema,
  type ChallengeAdmin,
  type ChallengeAdminInput,
  type NaturalAreaAdmin,
  type NaturalAreaAdminInput,
  type Place,
  type PlaceFields,
} from "@namazu/shared";
import { apiRequest } from "../../lib/api";

const enc = encodeURIComponent;

export function listAdminChallenges(): Promise<ChallengeAdmin[]> {
  return apiRequest("/admin/challenges", challengeAdminListResponseSchema).then(
    (d) => d.challenges,
  );
}

/** Sin id crea el reto; con id lo edita (la clave no cambia). */
export function saveAdminChallenge(
  id: string | null,
  input: ChallengeAdminInput,
): Promise<ChallengeAdmin> {
  return id
    ? apiRequest(`/admin/challenges/${enc(id)}`, challengeAdminSchema, {
        method: "PUT",
        body: input,
      })
    : apiRequest("/admin/challenges", challengeAdminSchema, { method: "POST", body: input });
}

export function listAdminPlaces(): Promise<Place[]> {
  return apiRequest("/admin/places", placeListResponseSchema).then((d) => d.places);
}

export function savePlace(id: string | null, input: PlaceFields): Promise<Place> {
  return id
    ? apiRequest(`/admin/places/${enc(id)}`, placeSchema, { method: "PUT", body: input })
    : apiRequest("/admin/places", placeSchema, { method: "POST", body: input });
}

export function deletePlace(id: string): Promise<void> {
  return apiRequest(`/admin/places/${enc(id)}`, null, { method: "DELETE" });
}

export function listAdminAreas(): Promise<NaturalAreaAdmin[]> {
  return apiRequest("/admin/natural-areas", naturalAreaAdminListResponseSchema).then(
    (d) => d.areas,
  );
}

export function saveArea(
  id: string | null,
  input: NaturalAreaAdminInput,
): Promise<NaturalAreaAdmin> {
  return id
    ? apiRequest(`/admin/natural-areas/${enc(id)}`, naturalAreaAdminSchema, {
        method: "PUT",
        body: input,
      })
    : apiRequest("/admin/natural-areas", naturalAreaAdminSchema, { method: "POST", body: input });
}

export function publishArea(id: string): Promise<NaturalAreaAdmin> {
  return apiRequest(`/admin/natural-areas/${enc(id)}/publish`, naturalAreaAdminSchema, {
    method: "POST",
  });
}

export function deleteArea(id: string): Promise<void> {
  return apiRequest(`/admin/natural-areas/${enc(id)}`, null, { method: "DELETE" });
}
