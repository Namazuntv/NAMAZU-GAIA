import type { Locale } from "@namazu/shared";
import type { MailMessage } from "./mailer.js";

const copy: Record<Locale, { subject: string; body: (link: string) => string }> = {
  es: {
    subject: "Restablece tu contraseña de NAMAZU-GAIA",
    body: (link) =>
      `Recibimos una solicitud para restablecer tu contraseña.\n\nAbre este enlace (válido 60 minutos):\n${link}\n\nSi no fuiste tú, ignora este correo; tu contraseña no cambiará.`,
  },
  en: {
    subject: "Reset your NAMAZU-GAIA password",
    body: (link) =>
      `We received a request to reset your password.\n\nOpen this link (valid for 60 minutes):\n${link}\n\nIf this was not you, ignore this email; your password will not change.`,
  },
};

export function passwordResetMessage(to: string, locale: Locale, link: string): MailMessage {
  const template = copy[locale];
  return { to, subject: template.subject, text: template.body(link) };
}
