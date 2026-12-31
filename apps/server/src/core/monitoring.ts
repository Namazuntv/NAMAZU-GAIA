import * as Sentry from "@sentry/node";

let enabled = false;

const SECRET_HEADERS = new Set(["authorization", "cookie", "set-cookie"]);

interface ScrubbableEvent {
  request?: {
    headers?: Record<string, string>;
    cookies?: unknown;
    data?: unknown;
  };
}

/**
 * Quita de un evento lo que no debe salir del servidor: cabeceras de sesión, cookies y el cuerpo
 * de la petición (en el login viaja la contraseña). Sentry no envía datos personales por defecto.
 */
export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  const request = event.request;
  if (!request) return event;
  if (request.headers) {
    request.headers = Object.fromEntries(
      Object.entries(request.headers).filter(([name]) => !SECRET_HEADERS.has(name.toLowerCase())),
    );
  }
  delete request.cookies;
  delete request.data;
  return event;
}

/** Activa el registro de errores solo si hay DSN. Sin DSN no se envía nada. */
export function initMonitoring(options: { dsn?: string; environment: string }): boolean {
  if (!options.dsn) return false;
  // Sentry no envía datos personales por defecto (sendDefaultPii está desactivado).
  Sentry.init({
    dsn: options.dsn,
    environment: options.environment,
    tracesSampleRate: 0,
    beforeSend: (event) => scrubEvent(event),
  });
  enabled = true;
  return true;
}

export function isMonitoringEnabled(): boolean {
  return enabled;
}

/** Envía una excepción inesperada si el registro de errores está activo. */
export function captureError(err: unknown): void {
  if (enabled) Sentry.captureException(err);
}
