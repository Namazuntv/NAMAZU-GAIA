import * as Sentry from "@sentry/react";

/**
 * Quita la query y el fragmento de una URL. Los enlaces de recuperación llevan el token en
 * `?token=`: esa URL nunca debe salir de la aplicación.
 */
export function stripQuery(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

interface ScrubbableEvent {
  request?: {
    url?: string;
    headers?: Record<string, string>;
    cookies?: unknown;
    data?: unknown;
  };
}

/** Limpia un evento de error antes de enviarlo: URL sin query, sin cookies, sin cuerpo ni cabeceras de sesión. */
export function scrubClientEvent<T extends ScrubbableEvent>(event: T): T {
  const request = event.request;
  if (!request) return event;
  if (request.url) request.url = stripQuery(request.url);
  if (request.headers) {
    request.headers = Object.fromEntries(
      Object.entries(request.headers).filter(
        ([name]) => !["cookie", "authorization"].includes(name.toLowerCase()),
      ),
    );
  }
  delete request.cookies;
  delete request.data;
  return event;
}

/** Las migas de navegación también guardan URLs con el token. */
export function scrubBreadcrumb<T extends { data?: Record<string, unknown> }>(breadcrumb: T): T {
  if (!breadcrumb.data) return breadcrumb;
  for (const key of ["from", "to", "url"]) {
    const value = breadcrumb.data[key];
    if (typeof value === "string") breadcrumb.data[key] = stripQuery(value);
  }
  return breadcrumb;
}

/** Activa el registro de errores solo si hay DSN configurado. */
export function initMonitoring(dsn: string | undefined, environment: string): boolean {
  if (!dsn) return false;
  // Sentry no envía datos personales por defecto (sendDefaultPii está desactivado).
  Sentry.init({
    dsn,
    environment,
    tracesSampleRate: 0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    beforeSend: (event) => scrubClientEvent(event),
    beforeBreadcrumb: (breadcrumb) => scrubBreadcrumb(breadcrumb),
  });
  return true;
}
