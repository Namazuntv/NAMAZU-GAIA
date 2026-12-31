import { Schema, Types, model } from "mongoose";
import type { LibraryKind, LibrarySource } from "@namazu/shared";
import { escapeRegex, searchPaths } from "./library.search.js";

export type LibraryStatus = "borrador" | "publicado";

/** Ficha tal como está guardada. `fields` contiene solo los campos propios del tipo. */
export interface LibraryRecord {
  id: string;
  kind: LibraryKind;
  status: LibraryStatus;
  externalId: string | null;
  source: LibrarySource;
  reviewedAt: string | null;
  fields: Record<string, unknown>;
}

export interface NewLibraryDraft {
  kind: LibraryKind;
  externalId: string | null;
  source: LibrarySource;
  fields: Record<string, unknown>;
}

export interface LibraryListFilter {
  kind: LibraryKind;
  q?: string;
  country?: string;
  offset: number;
  limit: number;
}

export type UpsertAction = "created" | "updated" | "kept";

export interface LibraryRepository {
  /**
   * Crea o actualiza un borrador por `externalId`. Una ficha ya publicada no se toca:
   * una reimportación no puede cambiar contenido revisado por una persona.
   */
  upsertDraft(draft: NewLibraryDraft): Promise<{ id: string; action: UpsertAction }>;
  listPublished(filter: LibraryListFilter): Promise<LibraryRecord[]>;
  findPublished(kind: LibraryKind, id: string): Promise<LibraryRecord | null>;
  findById(id: string): Promise<LibraryRecord | null>;
  listDrafts(): Promise<LibraryRecord[]>;
  publish(id: string, reviewedAt: string): Promise<LibraryRecord | null>;
  /** Todas las fichas de un tipo, publicadas o no, para el panel de administración. */
  listAllOfKind(kind: LibraryKind): Promise<LibraryRecord[]>;
  /** Sustituye la fuente y los campos. Mantiene el tipo y el estado de publicación. */
  updateFields(
    id: string,
    source: LibrarySource,
    fields: Record<string, unknown>,
  ): Promise<LibraryRecord | null>;
  remove(id: string): Promise<boolean>;
}

interface LibraryDoc {
  _id: Types.ObjectId;
  kind: LibraryKind;
  status: LibraryStatus;
  externalId: string | null;
  source: LibrarySource;
  reviewedAt: Date | null;
  fields: Record<string, unknown>;
  createdAt: Date;
}

const libraryEntrySchema = new Schema(
  {
    kind: { type: String, required: true, enum: ["species", "ecosystem", "natural-area"] },
    status: { type: String, required: true, enum: ["borrador", "publicado"], default: "borrador" },
    externalId: { type: String, default: null },
    source: {
      name: { type: String, required: true },
      url: { type: String, required: true },
      license: { type: String, required: true },
    },
    reviewedAt: { type: Date, default: null },
    fields: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: true }, versionKey: false },
);

// Un identificador externo aparece una sola vez (las fichas manuales no lo tienen).
libraryEntrySchema.index(
  { externalId: 1 },
  { unique: true, partialFilterExpression: { externalId: { $type: "string" } } },
);
libraryEntrySchema.index({ kind: 1, status: 1, reviewedAt: -1 });

const LibraryModel = model<LibraryDoc>("LibraryEntry", libraryEntrySchema);

function toRecord(doc: LibraryDoc): LibraryRecord {
  return {
    id: doc._id.toString(),
    kind: doc.kind,
    status: doc.status,
    externalId: doc.externalId,
    source: doc.source,
    reviewedAt: doc.reviewedAt ? doc.reviewedAt.toISOString() : null,
    fields: doc.fields,
  };
}

function validId(id: string): boolean {
  return Types.ObjectId.isValid(id) && String(new Types.ObjectId(id)) === id;
}

export const mongoLibraryRepository: LibraryRepository = {
  async upsertDraft(draft) {
    const existing =
      draft.externalId === null
        ? null
        : await LibraryModel.findOne({ externalId: draft.externalId }).lean<LibraryDoc>().exec();

    if (existing) {
      if (existing.status === "publicado") return { id: existing._id.toString(), action: "kept" };
      await LibraryModel.updateOne(
        { _id: existing._id },
        { $set: { source: draft.source, fields: draft.fields } },
      ).exec();
      return { id: existing._id.toString(), action: "updated" };
    }

    const doc = await LibraryModel.create({
      kind: draft.kind,
      status: "borrador",
      externalId: draft.externalId,
      source: draft.source,
      reviewedAt: null,
      fields: draft.fields,
    });
    return { id: doc._id.toString(), action: "created" };
  },

  async listPublished(filter) {
    const query: Record<string, unknown> = { kind: filter.kind, status: "publicado" };
    if (filter.country !== undefined) query["fields.countryCode"] = filter.country;
    if (filter.q !== undefined && filter.q.length > 0) {
      const pattern = new RegExp(escapeRegex(filter.q), "i");
      query.$or = searchPaths(filter.kind).map((path) => ({ [path]: pattern }));
    }
    const docs = await LibraryModel.find(query)
      .sort({ reviewedAt: -1, _id: -1 })
      .skip(filter.offset)
      .limit(filter.limit)
      .lean<LibraryDoc[]>()
      .exec();
    return docs.map(toRecord);
  },

  async findPublished(kind, id) {
    if (!validId(id)) return null;
    const doc = await LibraryModel.findOne({ _id: id, kind, status: "publicado" })
      .lean<LibraryDoc>()
      .exec();
    return doc ? toRecord(doc) : null;
  },

  async findById(id) {
    if (!validId(id)) return null;
    const doc = await LibraryModel.findById(id).lean<LibraryDoc>().exec();
    return doc ? toRecord(doc) : null;
  },

  async listDrafts() {
    const docs = await LibraryModel.find({ status: "borrador" })
      .sort({ createdAt: 1 })
      .lean<LibraryDoc[]>()
      .exec();
    return docs.map(toRecord);
  },

  async publish(id, reviewedAt) {
    if (!validId(id)) return null;
    const doc = await LibraryModel.findByIdAndUpdate(
      id,
      { $set: { status: "publicado", reviewedAt: new Date(reviewedAt) } },
      { returnDocument: "after" },
    )
      .lean<LibraryDoc>()
      .exec();
    return doc ? toRecord(doc) : null;
  },

  async listAllOfKind(kind) {
    const docs = await LibraryModel.find({ kind })
      .sort({ createdAt: -1 })
      .lean<LibraryDoc[]>()
      .exec();
    return docs.map(toRecord);
  },

  async updateFields(id, source, fields) {
    if (!validId(id)) return null;
    const doc = await LibraryModel.findByIdAndUpdate(
      id,
      { $set: { source, fields } },
      { returnDocument: "after" },
    )
      .lean<LibraryDoc>()
      .exec();
    return doc ? toRecord(doc) : null;
  },

  async remove(id) {
    if (!validId(id)) return false;
    const result = await LibraryModel.deleteOne({ _id: id }).exec();
    return result.deletedCount === 1;
  },
};
