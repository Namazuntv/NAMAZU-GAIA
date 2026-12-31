# ADR 0004: Proveedor de correo con Resend

**Estado:** aceptada

## Contexto

La recuperación de contraseña necesita enviar correos transaccionales. El presupuesto debe ser cero en la fase beta.

## Opciones consideradas

| Opción     | Plan gratuito                                        | Motivo de descarte o elección                                    |
| ---------- | ---------------------------------------------------- | ---------------------------------------------------------------- |
| **Resend** | 3.000 correos al mes, máximo 100 al día, sin tarjeta | **Elegida**: volumen de recuperación muy bajo, SDK de TypeScript |
| Brevo      | 300 correos al día compartidos con marketing         | Sello "Sent with Brevo" en el plan gratuito                      |
| SendGrid   | Solo prueba de 60 días                               | Sin plan gratuito permanente desde 2025                          |

## Decisión

Resend, con una interfaz `Mailer` en el servidor. En desarrollo, sin `RESEND_API_KEY`, los correos se escriben en el log, sin enviarse.

## Consecuencias

- Hay que registrar el dominio con registros SPF y DKIM. Depende de la compra del dominio.
- Confirmar límites en resend.com/pricing antes del despliegue, porque las fuentes no coinciden en el número de dominios incluidos en el plan gratuito.
