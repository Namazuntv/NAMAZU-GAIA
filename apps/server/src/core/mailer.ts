import { logger } from "./logger.js";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/** Puerto de correo: la lógica de negocio depende de esta interfaz, no de un proveedor. */
export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

/** Envío real con Resend (ADR 0004). Usa fetch para no depender de un SDK. */
export class ResendMailer implements Mailer {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(message: MailMessage): Promise<void> {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
    });
    if (!response.ok) {
      throw new Error(`El proveedor de correo respondió ${response.status}`);
    }
  }
}

/** Desarrollo sin clave: escribe el correo en el log en lugar de enviarlo. */
export class LogMailer implements Mailer {
  constructor(private readonly exposeBody: boolean) {}

  send(message: MailMessage): Promise<void> {
    logger.info(
      { subject: message.subject, ...(this.exposeBody ? { body: message.text } : {}) },
      "Correo simulado (sin RESEND_API_KEY)",
    );
    return Promise.resolve();
  }
}
