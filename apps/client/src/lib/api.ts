import type { ZodType } from "zod";
import { apiErrorSchema, publicUserSchema } from "@namazu/shared";
import { useAuthStore } from "./auth-store";

const configuredUrl = (import.meta.env as { VITE_API_URL?: string }).VITE_API_URL;
export const API_URL: string = configuredUrl ?? "/api";

/** Cabecera que exige el servidor en endpoints con cookie (protección CSRF). */
const CSRF_HEADER = { "X-Requested-With": "namazu-gaia" } as const;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Si es true (por defecto), envía el access token y, ante un 401, intenta renovar la sesión una vez. */
  auth?: boolean;
}

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Renueva la sesión con la cookie httpOnly.
 * Las llamadas concurrentes comparten una sola petición: enviar el mismo refresh token dos veces
 * activaría la detección de reutilización del servidor y cerraría la sesión.
 */
export function refreshSession(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { ...CSRF_HEADER },
      });
      if (!res.ok) {
        useAuthStore.getState().clearSession();
        return false;
      }
      const data = (await res.json()) as { user: unknown; accessToken: string };
      useAuthStore.getState().setSession({
        user: publicUserSchema.parse(data.user),
        accessToken: data.accessToken,
      });
      return true;
    } catch {
      useAuthStore.getState().clearSession();
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function toApiError(res: Response): Promise<ApiError> {
  const json: unknown = await res.json().catch(() => null);
  const parsed = apiErrorSchema.safeParse(json);
  if (parsed.success) {
    const { code, message, details } = parsed.data.error;
    return new ApiError(res.status, code, message, details);
  }
  return new ApiError(res.status, "UNKNOWN", res.statusText || "Error inesperado");
}

/** Envía la petición y devuelve la respuesta cruda. Reintenta una vez tras renovar la sesión. */
export async function sendRequest(path: string, options: RequestOptions = {}): Promise<Response> {
  const { method = "GET", body, auth = true } = options;

  const send = (): Promise<Response> => {
    const headers: Record<string, string> = { ...CSRF_HEADER };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const token = useAuthStore.getState().accessToken;
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    return fetch(`${API_URL}${path}`, {
      method,
      credentials: "include",
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  let res = await send();
  if (res.status === 401 && auth && (await refreshSession())) {
    res = await send();
  }
  return res;
}

/** Petición JSON al API. Valida la respuesta con el esquema Zod compartido. */
export async function apiRequest<T>(
  path: string,
  schema: ZodType<T> | null,
  options: RequestOptions = {},
): Promise<T> {
  const res = await sendRequest(path, options);
  if (!res.ok) throw await toApiError(res);
  if (res.status === 204 || !schema) return undefined as T;
  return schema.parse(await res.json());
}
