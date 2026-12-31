import { Schema, model } from "mongoose";
import type { CarbonCategory } from "@namazu/shared";
import type { FactorRecord } from "./seed.js";

/** Factores de emisión en base de datos. Se cargan desde el JSON generado al arrancar. */
export interface FactorRepository {
  upsertMany(records: FactorRecord[]): Promise<void>;
  findAll(): Promise<FactorRecord[]>;
}

interface FactorDoc {
  id: string;
  category: CarbonCategory;
  country: string;
  value: number;
  unit: string;
  labelEs: string;
  labelEn: string;
  sourceId: string;
  sourceYear: string;
}

const factorSchema = new Schema<FactorDoc>(
  {
    id: { type: String, required: true },
    category: { type: String, required: true, enum: ["transport", "energy", "food", "waste"] },
    country: { type: String, required: true },
    value: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    labelEs: { type: String, required: true },
    labelEn: { type: String, required: true },
    sourceId: { type: String, required: true },
    sourceYear: { type: String, required: true },
  },
  { versionKey: false },
);

// Un factor es único por identificador, país y año de fuente: un año nuevo crea filas nuevas.
factorSchema.index({ id: 1, country: 1, sourceYear: 1 }, { unique: true });

const FactorModel = model<FactorDoc>("EmissionFactor", factorSchema);

export const mongoFactorRepository: FactorRepository = {
  async upsertMany(records) {
    if (records.length === 0) return;
    await FactorModel.bulkWrite(
      records.map((r) => ({
        updateOne: {
          filter: { id: r.id, country: r.country, sourceYear: r.sourceYear },
          update: { $set: { ...r } },
          upsert: true,
        },
      })),
    );
  },

  async findAll() {
    const docs = await FactorModel.find().lean<FactorDoc[]>().exec();
    return docs.map((d) => ({
      id: d.id,
      category: d.category,
      country: d.country,
      value: d.value,
      unit: d.unit,
      labelEs: d.labelEs,
      labelEn: d.labelEn,
      sourceId: d.sourceId,
      sourceYear: d.sourceYear,
    }));
  },
};
