import { Schema, model } from "mongoose";

export type AdminTargetType = "challenge" | "place" | "natural-area";

export interface AdminEventRecord {
  actorId: string;
  action: string;
  targetType: AdminTargetType;
  targetId: string;
  at: Date;
}

/** Registro de acciones del panel: quién hizo qué y sobre qué. Solo se añade; no hay edición ni borrado. */
export interface AdminEventRepository {
  append(event: AdminEventRecord): Promise<void>;
}

const adminEventSchema = new Schema(
  {
    actorId: { type: String, required: true },
    action: { type: String, required: true },
    targetType: {
      type: String,
      required: true,
      enum: ["challenge", "place", "natural-area"],
    },
    targetId: { type: String, required: true },
    at: { type: Date, required: true, index: true },
  },
  { versionKey: false },
);

const AdminEventModel = model("AdminEvent", adminEventSchema);

export const mongoAdminEventRepository: AdminEventRepository = {
  async append(event) {
    await AdminEventModel.create(event);
  },
};
