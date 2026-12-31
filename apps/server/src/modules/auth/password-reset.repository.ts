import { Schema, model, type Types } from "mongoose";

export interface PasswordResetRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

/** Tokens de recuperación de contraseña. Un solo uso y caducidad corta. */
export interface PasswordResetRepository {
  create(reset: { userId: string; tokenHash: string; expiresAt: Date }): Promise<void>;
  findByHash(tokenHash: string): Promise<PasswordResetRecord | null>;
  /** Marca como usado solo si no lo estaba. Evita que el mismo enlace se use dos veces. */
  markUsedIfUnused(id: string): Promise<boolean>;
  deleteAllForUser(userId: string): Promise<void>;
}

interface ResetDoc {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

const resetSchema = new Schema<ResetDoc>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  usedAt: { type: Date, default: null },
});

const ResetModel = model<ResetDoc>("PasswordReset", resetSchema);

export const mongoPasswordResetRepository: PasswordResetRepository = {
  async create(reset) {
    await ResetModel.create(reset);
  },

  async findByHash(tokenHash) {
    const doc = await ResetModel.findOne({ tokenHash }).lean<ResetDoc>().exec();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      tokenHash: doc.tokenHash,
      expiresAt: doc.expiresAt,
      usedAt: doc.usedAt,
    };
  },

  async markUsedIfUnused(id) {
    const result = await ResetModel.updateOne(
      { _id: id, usedAt: null },
      { $set: { usedAt: new Date() } },
    ).exec();
    return result.modifiedCount === 1;
  },

  async deleteAllForUser(userId) {
    await ResetModel.deleteMany({ userId }).exec();
  },
};
