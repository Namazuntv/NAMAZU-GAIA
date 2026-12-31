import {
  libraryListResponseSchema,
  type LibraryKind,
  type LibraryListResponse,
} from "@namazu/shared";
import { apiRequest } from "../../lib/api";

export interface LibraryListParams {
  kind: LibraryKind;
  q?: string;
  country?: string;
  offset: number;
  limit: number;
}

/** Listado público de fichas publicadas. No necesita sesión. */
export function listLibrary(params: LibraryListParams): Promise<LibraryListResponse> {
  return apiRequest(`/library?${buildLibraryQuery(params)}`, libraryListResponseSchema, {
    auth: false,
  });
}

/** Construye la query string omitiendo los filtros vacíos. */
export function buildLibraryQuery(params: LibraryListParams): string {
  const search = new URLSearchParams({
    kind: params.kind,
    offset: String(params.offset),
    limit: String(params.limit),
  });
  if (params.q) search.set("q", params.q);
  if (params.country) search.set("country", params.country);
  return search.toString();
}
