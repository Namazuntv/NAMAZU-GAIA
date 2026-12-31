import { Schema, model, type Types } from "mongoose";

export interface SessionRecord {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface NewSession {
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
}

/** Refresh tokens rotados. Se guardan como hash; la familia agrupa una cadena de rotaciones. */
export interface SessionRepository {
  create(session: NewSession): Promise<SessionRecord>;
  findByHash(tokenHash: string): Promise<SessionRecord | null>;
  /** Marca como revocado solo si estaba activo. Devuelve false si otra petición ya lo rotó. */
  revokeIfActive(id: string): Promise<boolean>;
  revokeFamily(familyId: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<void>;
  deleteAllForUser(userId: string): Promise<void>;
}

interface SessionDoc {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

const sessionSchema = new Schema<SessionDoc>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  familyId: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: { type: Date, default: null },
});

const SessionModel = model<SessionDoc>("RefreshSession", sessionSchema);

function toRecord(doc: SessionDoc): SessionRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    familyId: doc.familyId,
    tokenHash: doc.tokenHash,
    expiresAt: doc.expiresAt,
    revokedAt: doc.revokedAt,
  };
}

export const mongoSessionRepository: SessionRepository = {
  async create(session) {
    const doc = await SessionModel.create(session);
    return toRecord(doc.toObject());
  },

  async findByHash(tokenHash) {
    const doc = await SessionModel.findOne({ tokenHash }).lean<SessionDoc>().exec();
    return doc ? toRecord(doc) : null;
  },

  async revokeIfActive(id) {
    const result = await SessionModel.updateOne(
      { _id: id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ).exec();
    return result.modifiedCount === 1;
  },

  async revokeFamily(familyId) {
    await SessionModel.updateMany(
      { familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ).exec();
  },

  async revokeAllForUser(userId) {
    await SessionModel.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ).exec();
  },

  async deleteAllForUser(userId) {
    await SessionModel.deleteMany({ userId }).exec();
  },
};
