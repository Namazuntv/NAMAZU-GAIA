import type { TFunction } from "i18next";
import { ApiError } from "./api";

/** Traduce un error a un mensaje para el usuario según su código estable. */
export function errorMessage(err: unknown, t: TFunction): string {
  if (err instanceof ApiError) {
    return t(`errors.${err.code}`, { defaultValue: t("errors.UNKNOWN") });
  }
  if (err instanceof TypeError) {
    return t("errors.NETWORK");
  }
  return t("errors.UNKNOWN");
}
