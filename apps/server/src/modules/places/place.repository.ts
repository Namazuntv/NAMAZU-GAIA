import { Schema, Types, model } from "mongoose";
import { PLACE_CATEGORIES, type LibrarySource, type Place, type PlaceFields } from "@namazu/shared";

export interface PlaceRepository {
  /** Lugares publicados, ordenados por nombre, con límite. */
  listPublished(limit: number): Promise<Place[]>;
  /** Todos los lugares, publicados o no, para el panel. */
  listAll(): Promise<Place[]>;
  create(input: PlaceFields): Promise<Place>;
  update(id: string, input: PlaceFields): Promise<Place | null>;
  remove(id: string): Promise<boolean>;
}

interface PlaceDoc {
  _id: Types.ObjectId;
  name: string;
  category: string;
  address: string | null;
  /** GeoJSON: las coordenadas van como [lng, lat]. */
  location: { type: "Point"; coordinates: [number, number] };
  source: LibrarySource;
  published: boolean;
}

const placeSchema = new Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true, enum: [...PLACE_CATEGORIES] },
    address: { type: String, default: null },
    location: {
      type: { type: String, enum: ["Point"], required: true },
      coordinates: { type: [Number], required: true },
    },
    source: {
      name: { type: String, required: true },
      url: { type: String, required: true },
      license: { type: String, required: true },
    },
    published: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, versionKey: false },
);

placeSchema.index({ location: "2dsphere" });

const PlaceModel = model<PlaceDoc>("EcoPlace", placeSchema);

function toPlace(doc: PlaceDoc): Place {
  const [lng, lat] = doc.location.coordinates;
  return {
    id: doc._id.toString(),
    name: doc.name,
    category: doc.category as Place["category"],
    address: doc.address,
    location: { lat, lng },
    source: doc.source,
    published: doc.published,
  };
}

function toGeoJson(input: PlaceFields): PlaceDoc["location"] {
  return { type: "Point", coordinates: [input.location.lng, input.location.lat] };
}

function validId(id: string): boolean {
  return Types.ObjectId.isValid(id) && String(new Types.ObjectId(id)) === id;
}

export const mongoPlaceRepository: PlaceRepository = {
  async listPublished(limit) {
    const docs = await PlaceModel.find({ published: true })
      .sort({ name: 1, _id: 1 })
      .limit(limit)
      .lean<PlaceDoc[]>()
      .exec();
    return docs.map(toPlace);
  },

  async listAll() {
    const docs = await PlaceModel.find().sort({ name: 1, _id: 1 }).lean<PlaceDoc[]>().exec();
    return docs.map(toPlace);
  },

  async create(input) {
    const doc = await PlaceModel.create({
      name: input.name,
      category: input.category,
      address: input.address,
      location: toGeoJson(input),
      source: input.source,
      published: input.published,
    });
    return toPlace(doc.toObject());
  },

  async update(id, input) {
    if (!validId(id)) return null;
    const doc = await PlaceModel.findByIdAndUpdate(
      id,
      {
        $set: {
          name: input.name,
          category: input.category,
          address: input.address,
          location: toGeoJson(input),
          source: input.source,
          published: input.published,
        },
      },
      { returnDocument: "after" },
    )
      .lean<PlaceDoc>()
      .exec();
    return doc ? toPlace(doc) : null;
  },

  async remove(id) {
    if (!validId(id)) return false;
    const result = await PlaceModel.deleteOne({ _id: id }).exec();
    return result.deletedCount === 1;
  },
};
