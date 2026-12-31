import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../core/errors.js";
import { captureError } from "../core/monitoring.js";
import { logger } from "../core/logger.js";

/** Respuesta uniforme: { error: { code, message, details? } }. Nunca expone stack en producción. */
export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Ruta no encontrada" } });
};

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Datos no válidos",
        details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }

  logger.error({ err }, "Error no controlado");
  captureError(err);
  res.status(500).json({ error: { code: "INTERNAL", message: "Error interno del servidor" } });
};
