import { Schema, Types, model, type HydratedDocument } from "mongoose";
import type { CarbonCategory, CarbonEntry, CarbonLineResult } from "@namazu/shared";

export interface StoredCarbonEntry extends CarbonEntry {
  userId: string;
}

export interface NewCarbonEntry {
  userId: string;
  period: string;
  countryCode: string | null;
  totalKgCo2e: number;
  byCategory: Record<CarbonCategory, number>;
  lines: CarbonLineResult[];
}

/** Cálculos guardados por usuario. Cada cálculo guarda sus líneas y factores usados. */
export interface CarbonEntryRepository {
  create(entry: NewCarbonEntry): Promise<StoredCarbonEntry>;
  listByUser(userId: string, limit: number): Promise<StoredCarbonEntry[]>;
  deleteForUser(userId: string, id: string): Promise<boolean>;
  deleteAllForUser(userId: string): Promise<void>;
}

interface EntryDoc {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  period: string;
  countryCode: string | null;
  totalKgCo2e: number;
  byCategory: Record<CarbonCategory, number>;
  lines: CarbonLineResult[];
  createdAt: Date;
}

const entrySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    period: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    countryCode: { type: String, default: null },
    totalKgCo2e: { type: Number, required: true, min: 0 },
    byCategory: {
      transport: { type: Number, default: 0 },
      energy: { type: Number, default: 0 },
      food: { type: Number, default: 0 },
      waste: { type: Number, default: 0 },
    },
    lines: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

entrySchema.index({ userId: 1, createdAt: -1 });

const EntryModel = model<EntryDoc>("CarbonEntry", entrySchema);

function toStored(doc: EntryDoc): StoredCarbonEntry {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    period: doc.period,
    createdAt: doc.createdAt.toISOString(),
    countryCode: doc.countryCode,
    totalKgCo2e: doc.totalKgCo2e,
    byCategory: doc.byCategory,
    lines: doc.lines,
  };
}

export const mongoCarbonEntryRepository: CarbonEntryRepository = {
  async create(entry) {
    const doc: HydratedDocument<EntryDoc> = await EntryModel.create(entry);
    return toStored(doc.toObject());
  },

  async listByUser(userId, limit) {
    const docs = await EntryModel.find({ userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean<EntryDoc[]>()
      .exec();
    return docs.map(toStored);
  },

  async deleteForUser(userId, id) {
    if (!Types.ObjectId.isValid(id)) return false;
    const result = await EntryModel.deleteOne({ _id: id, userId }).exec();
    return result.deletedCount === 1;
  },

  async deleteAllForUser(userId) {
    await EntryModel.deleteMany({ userId }).exec();
  },
};
