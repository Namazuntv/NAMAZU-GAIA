import { Schema, Types, model } from "mongoose";
import type { CarbonCategory, ChallengeAdminInput } from "@namazu/shared";
import { conflict } from "../../core/errors.js";

export interface ChallengeRecord {
  id: string;
  key: string;
  title: { es: string; en: string };
  description: { es: string; en: string };
  category: CarbonCategory;
  targetDays: number;
  points: number;
}

/** Reto con su estado, para el panel de administración. */
export interface ChallengeAdminRecord extends ChallengeRecord {
  active: boolean;
}

export interface CheckInRecord {
  challengeId: string;
  date: string;
}

/** Datos editables de un reto. La clave no cambia tras crearlo. */
export type ChallengeEditable = Omit<ChallengeAdminInput, "key">;

export interface ChallengeRepository {
  /** Crea o actualiza un reto del catálogo por su clave estable. */
  upsertChallenge(definition: Omit<ChallengeRecord, "id">): Promise<void>;
  listActive(): Promise<ChallengeRecord[]>;
  findActive(id: string): Promise<ChallengeRecord | null>;
  /** Todos los retos, también los inactivos. */
  listAll(): Promise<ChallengeAdminRecord[]>;
  /** Crea un reto nuevo. Lanza conflicto si la clave ya existe. */
  create(input: ChallengeAdminInput): Promise<ChallengeAdminRecord>;
  update(id: string, input: ChallengeEditable): Promise<ChallengeAdminRecord | null>;
  listCheckIns(userId: string): Promise<CheckInRecord[]>;
  /** false si ese día ya estaba registrado para ese reto. */
  addCheckIn(userId: string, challengeId: string, date: string): Promise<boolean>;
  deleteCheckInsForUser(userId: string): Promise<void>;
}

interface ChallengeDoc {
  _id: Types.ObjectId;
  key: string;
  title: { es: string; en: string };
  description: { es: string; en: string };
  category: CarbonCategory;
  targetDays: number;
  points: number;
  active: boolean;
}

interface CheckInDoc {
  userId: string;
  challengeId: Types.ObjectId;
  date: string;
}

const challengeSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    title: { es: { type: String, required: true }, en: { type: String, required: true } },
    description: { es: { type: String, required: true }, en: { type: String, required: true } },
    category: { type: String, required: true, enum: ["transport", "energy", "food", "waste"] },
    targetDays: { type: Number, required: true, min: 1, max: 60 },
    points: { type: Number, required: true, min: 1, max: 100 },
    active: { type: Boolean, default: true, index: true },
  },
  { versionKey: false },
);

const checkInSchema = new Schema(
  {
    userId: { type: String, required: true },
    challengeId: { type: Schema.Types.ObjectId, ref: "Challenge", required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  },
  { versionKey: false },
);

// Un reto cuenta un día una sola vez por persona: el índice único lo garantiza aunque lleguen dos peticiones a la vez.
checkInSchema.index({ userId: 1, challengeId: 1, date: 1 }, { unique: true });
checkInSchema.index({ userId: 1 });

const ChallengeModel = model<ChallengeDoc>("Challenge", challengeSchema);
const CheckInModel = model<CheckInDoc>("ChallengeCheckIn", checkInSchema);

function toChallenge(doc: ChallengeDoc): ChallengeRecord {
  return {
    id: doc._id.toString(),
    key: doc.key,
    title: doc.title,
    description: doc.description,
    category: doc.category,
    targetDays: doc.targetDays,
    points: doc.points,
  };
}

function toAdminChallenge(doc: ChallengeDoc): ChallengeAdminRecord {
  return { ...toChallenge(doc), active: doc.active };
}

function validId(id: string): boolean {
  return Types.ObjectId.isValid(id) && String(new Types.ObjectId(id)) === id;
}

export const mongoChallengeRepository: ChallengeRepository = {
  async upsertChallenge(definition) {
    await ChallengeModel.updateOne(
      { key: definition.key },
      { $set: { ...definition, active: true } },
      { upsert: true },
    ).exec();
  },

  async listActive() {
    const docs = await ChallengeModel.find({ active: true })
      .sort({ key: 1 })
      .lean<ChallengeDoc[]>()
      .exec();
    return docs.map(toChallenge);
  },

  async findActive(id) {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await ChallengeModel.findOne({ _id: id, active: true }).lean<ChallengeDoc>().exec();
    return doc ? toChallenge(doc) : null;
  },

  async listAll() {
    const docs = await ChallengeModel.find().sort({ key: 1 }).lean<ChallengeDoc[]>().exec();
    return docs.map(toAdminChallenge);
  },

  async create(input) {
    try {
      const doc = await ChallengeModel.create({ ...input });
      return toAdminChallenge(doc.toObject());
    } catch (err: unknown) {
      if (typeof err === "object" && err !== null && (err as { code?: number }).code === 11000) {
        throw conflict("Ya existe un reto con esa clave");
      }
      throw err;
    }
  },

  async update(id, input) {
    if (!validId(id)) return null;
    const doc = await ChallengeModel.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: "after" },
    )
      .lean<ChallengeDoc>()
      .exec();
    return doc ? toAdminChallenge(doc) : null;
  },

  async listCheckIns(userId) {
    const docs = await CheckInModel.find({ userId }).lean<CheckInDoc[]>().exec();
    return docs.map((d) => ({ challengeId: d.challengeId.toString(), date: d.date }));
  },

  async addCheckIn(userId, challengeId, date) {
    try {
      await CheckInModel.create({ userId, challengeId, date });
      return true;
    } catch (err: unknown) {
      if (typeof err === "object" && err !== null && (err as { code?: number }).code === 11000) {
        return false;
      }
      throw err;
    }
  },

  async deleteCheckInsForUser(userId) {
    await CheckInModel.deleteMany({ userId }).exec();
  },
};
