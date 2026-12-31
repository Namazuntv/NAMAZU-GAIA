import { Schema, model, type Types } from "mongoose";
import {
  ROLES,
  SUPPORTED_LOCALES,
  THEMES,
  type Locale,
  type Theme,
  type UserRole,
} from "@namazu/shared";

export interface UserDoc {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  countryCode: string | null;
  preferences: { locale: Locale; theme: Theme };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, default: "user" },
    countryCode: { type: String, default: null, match: /^[A-Z]{2}$/ },
    preferences: {
      locale: { type: String, enum: SUPPORTED_LOCALES, default: "es" },
      theme: { type: String, enum: THEMES, default: "light" },
    },
  },
  { timestamps: true },
);

export const UserModel = model<UserDoc>("User", userSchema);
