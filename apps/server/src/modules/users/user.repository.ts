import { Types } from "mongoose";
import type { Locale, Preferences, Theme, UserRole } from "@namazu/shared";
import { conflict } from "../../core/errors.js";
import { UserModel, type UserDoc } from "./user.model.js";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  countryCode: string | null;
  preferences: Preferences;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  countryCode: string | null;
  preferences: Preferences;
}

export interface UserPatch {
  name?: string;
  countryCode?: string | null;
  preferences?: Partial<{ locale: Locale; theme: Theme }>;
}

export interface UserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(user: NewUser): Promise<UserRecord>;
  update(id: string, patch: UserPatch): Promise<UserRecord | null>;
  updatePasswordHash(id: string, passwordHash: string): Promise<void>;
  delete(id: string): Promise<void>;
}

const DUPLICATE_KEY = 11000;

function toRecord(doc: UserDoc): UserRecord {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    role: doc.role,
    countryCode: doc.countryCode,
    preferences: { locale: doc.preferences.locale, theme: doc.preferences.theme },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export const mongoUserRepository: UserRepository = {
  async findById(id) {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await UserModel.findById(id).lean<UserDoc>().exec();
    return doc ? toRecord(doc) : null;
  },

  async findByEmail(email) {
    const doc = await UserModel.findOne({ email }).lean<UserDoc>().exec();
    return doc ? toRecord(doc) : null;
  },

  async create(user) {
    try {
      const doc = await UserModel.create(user);
      return toRecord(doc.toObject());
    } catch (err) {
      if ((err as { code?: number }).code === DUPLICATE_KEY) {
        throw conflict("Ya existe una cuenta con ese correo");
      }
      throw err;
    }
  },

  async update(id, patch) {
    const set: Record<string, unknown> = {};
    if (patch.name !== undefined) set.name = patch.name;
    if (patch.countryCode !== undefined) set.countryCode = patch.countryCode;
    if (patch.preferences?.locale !== undefined)
      set["preferences.locale"] = patch.preferences.locale;
    if (patch.preferences?.theme !== undefined) set["preferences.theme"] = patch.preferences.theme;

    const doc = await UserModel.findByIdAndUpdate(id, { $set: set }, { new: true })
      .lean<UserDoc>()
      .exec();
    return doc ? toRecord(doc) : null;
  },

  async updatePasswordHash(id, passwordHash) {
    await UserModel.updateOne({ _id: id }, { $set: { passwordHash } }).exec();
  },

  async delete(id) {
    await UserModel.deleteOne({ _id: id }).exec();
  },
};
