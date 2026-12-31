import { refreshSession } from "./api";

/** Restaura la sesión al cargar la app usando la cookie httpOnly, si existe. */
export function restoreSession(): Promise<boolean> {
  return refreshSession();
}
