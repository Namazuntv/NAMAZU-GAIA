import {
  libraryEntrySchema,
  libraryFieldSchemas,
  type LibraryEntry,
  type LibraryKind,
  type LibraryListQuery,
  type LibraryListResponse,
  type LibrarySource,
  type NaturalAreaAdmin,
  type NaturalAreaAdminInput,
  naturalAreaAdminSchema,
  naturalAreaFieldsSchema,
} from "@namazu/shared";
import { notFound } from "../../core/errors.js";
import type { LibraryRecord, LibraryRepository, UpsertAction } from "./library.repository.js";

/** Ficha de área natural con su estado de publicación, para el panel. */
function toNaturalAreaAdmin(record: LibraryRecord): NaturalAreaAdmin {
  return naturalAreaAdminSchema.parse({
    id: record.id,
    kind: record.kind,
    ...record.fields,
    source: record.source,
    reviewedAt: record.reviewedAt,
    status: record.status,
  });
}

/** Convierte una ficha guardada en la forma pública y la valida. Los datos internos no salen. */
export function toEntry(record: LibraryRecord): LibraryEntry {
  return libraryEntrySchema.parse({
    id: record.id,
    kind: record.kind,
    ...record.fields,
    source: record.source,
    reviewedAt: record.reviewedAt,
  });
}

export interface DraftInput {
  kind: LibraryKind;
  externalId: string | null;
  source: LibrarySource;
  fields: unknown;
}

export class LibraryService {
  constructor(
    private readonly repo: LibraryRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Listado público: solo fichas publicadas. Pide una más para saber si hay página siguiente. */
  async list(query: LibraryListQuery): Promise<LibraryListResponse> {
    // El país solo aplica a áreas naturales; en otros tipos se ignora en lugar de vaciar el listado.
    const country = query.kind === "natural-area" ? query.country : undefined;
    const q = query.q && query.q.length > 0 ? query.q : undefined;
    const records = await this.repo.listPublished({
      kind: query.kind,
      q,
      country,
      offset: query.offset,
      limit: query.limit + 1,
    });
    return {
      entries: records.slice(0, query.limit).map(toEntry),
      hasMore: records.length > query.limit,
    };
  }

  async getPublished(kind: LibraryKind, id: string): Promise<LibraryEntry> {
    const record = await this.repo.findPublished(kind, id);
    if (!record) throw notFound("Ficha no encontrada");
    return toEntry(record);
  }

  /** Valida los campos según el tipo y guarda un borrador. Nunca publica. */
  async saveDraft(input: DraftInput): Promise<{ id: string; action: UpsertAction }> {
    const fields = libraryFieldSchemas[input.kind].parse(input.fields);
    return this.repo.upsertDraft({
      kind: input.kind,
      externalId: input.externalId,
      source: input.source,
      fields,
    });
  }

  async listDrafts(): Promise<LibraryEntry[]> {
    const records = await this.repo.listDrafts();
    return records.map(toEntry);
  }

  /** Acción de una persona revisora: la fecha de revisión es la del momento de publicar. */
  async publish(id: string): Promise<LibraryEntry> {
    const existing = await this.repo.findById(id);
    if (!existing) throw notFound("Ficha no encontrada");
    const published = await this.repo.publish(id, this.now().toISOString());
    if (!published) throw notFound("Ficha no encontrada");
    return toEntry(published);
  }

  /** Solo fichas de área natural: el panel de administración las gestiona; el resto de tipos entra por importación. */
  private async requireNaturalArea(id: string): Promise<LibraryRecord> {
    const record = await this.repo.findById(id);
    if (!record || record.kind !== "natural-area") throw notFound("Ficha no encontrada");
    return record;
  }

  async adminListNaturalAreas(): Promise<NaturalAreaAdmin[]> {
    const records = await this.repo.listAllOfKind("natural-area");
    return records.map(toNaturalAreaAdmin);
  }

  /** Crea la ficha como borrador: publicarla es un paso aparte, con revisión. */
  async adminCreateNaturalArea(input: NaturalAreaAdminInput): Promise<NaturalAreaAdmin> {
    const { id } = await this.saveDraft({
      kind: "natural-area",
      externalId: null,
      source: input.source,
      fields: input.fields,
    });
    return toNaturalAreaAdmin(await this.requireNaturalArea(id));
  }

  async adminUpdateNaturalArea(
    id: string,
    input: NaturalAreaAdminInput,
  ): Promise<NaturalAreaAdmin> {
    await this.requireNaturalArea(id);
    const fields = naturalAreaFieldsSchema.parse(input.fields);
    const updated = await this.repo.updateFields(id, input.source, fields);
    if (!updated) throw notFound("Ficha no encontrada");
    return toNaturalAreaAdmin(updated);
  }

  async adminPublishNaturalArea(id: string): Promise<NaturalAreaAdmin> {
    await this.requireNaturalArea(id);
    await this.publish(id);
    return toNaturalAreaAdmin(await this.requireNaturalArea(id));
  }

  async adminDeleteNaturalArea(id: string): Promise<void> {
    await this.requireNaturalArea(id);
    const removed = await this.repo.remove(id);
    if (!removed) throw notFound("Ficha no encontrada");
  }
}
