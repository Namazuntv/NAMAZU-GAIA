import { createHash, randomBytes } from "node:crypto";

/** Token aleatorio criptográficamente seguro, codificado en base64url. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Hash SHA-256 en hexadecimal. Los tokens se guardan así, nunca en claro. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
