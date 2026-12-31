/**
 * Concede el rol de administración a una cuenta existente. No hay forma de hacerlo desde la web:
 * es una decisión de operación, tomada con acceso a la base de datos.
 *
 * Uso (desde apps/server):
 *   pnpm --filter @namazu/server admin:promote -- --email correo@ejemplo.com
 */
import mongoose from "mongoose";
import { emailSchema } from "@namazu/shared";
import { connectDatabase, disconnectDatabase } from "../src/db.js";

function emailArgument(args: string[]): string {
  // pnpm reenvía el separador "--" como argumento literal: se descarta.
  const cleaned = args.filter((arg) => arg !== "--");
  const index = cleaned.indexOf("--email");
  const value = index === -1 ? undefined : cleaned[index + 1];
  if (!value) throw new Error("Uso: admin:promote -- --email correo@ejemplo.com");
  return emailSchema.parse(value);
}

async function main(): Promise<void> {
  const email = emailArgument(process.argv.slice(2));
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Falta MONGODB_URI (ver .env.example)");

  await connectDatabase(uri);
  try {
    const result = await mongoose.connection
      .collection("users")
      .updateOne({ email }, { $set: { role: "admin" } });
    if (result.matchedCount === 0) {
      throw new Error("No hay ninguna cuenta con ese correo. Regístrala primero en la web.");
    }
    console.log(
      result.modifiedCount === 1
        ? `Rol de administración concedido a ${email}.`
        : `${email} ya era administradora.`,
    );
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
