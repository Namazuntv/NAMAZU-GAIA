import type { Place, PlaceFields } from "@namazu/shared";
import { notFound } from "../../core/errors.js";
import type { PlaceRepository } from "./place.repository.js";

/** Límite del listado público: el mapa no necesita más de esto por ahora. */
export const MAX_PUBLIC_PLACES = 500;

export class PlaceService {
  constructor(private readonly repo: PlaceRepository) {}

  /** Lugares visibles en el mapa: solo los publicados. */
  async listPublished(): Promise<Place[]> {
    return this.repo.listPublished(MAX_PUBLIC_PLACES);
  }

  async adminList(): Promise<Place[]> {
    return this.repo.listAll();
  }

  async adminCreate(input: PlaceFields): Promise<Place> {
    return this.repo.create(input);
  }

  async adminUpdate(id: string, input: PlaceFields): Promise<Place> {
    const updated = await this.repo.update(id, input);
    if (!updated) throw notFound("Lugar no encontrado");
    return updated;
  }

  async adminDelete(id: string): Promise<void> {
    const removed = await this.repo.remove(id);
    if (!removed) throw notFound("Lugar no encontrado");
  }
}
