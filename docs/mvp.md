# MVP cerrado: NAMAZU-GAIA

Este documento congela el alcance del MVP (fase 0). Lo que no esté aquí va al backlog.

## Incluido en el MVP

| Área                   | Qué incluye                                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Cuenta                 | Registro, login, logout, recuperación de contraseña por correo, refresh token en cookie `httpOnly`, exportar y borrar cuenta              |
| Perfil                 | Nombre, país de residencia, preferencias (idioma, tema)                                                                                   |
| Calculadora            | Transporte, energía, alimentación y residuos. Resultado en kg CO₂e, con fuente y año de cada factor                                       |
| Historial              | Lista de cálculos y gráfica de evolución (Recharts)                                                                                       |
| Biblioteca natural     | Fichas de ecosistemas, especies y áreas protegidas, con búsqueda y filtros por tipo y región. Cada ficha tiene fuente y fecha de revisión |
| Idioma                 | Interfaz y contenido en español e inglés, con selector                                                                                    |
| Accesibilidad y diseño | WCAG 2.1 AA, modo claro y oscuro, responsive                                                                                              |
| Legal                  | Política de privacidad y términos de uso (texto en borrador, requiere revisión legal)                                                     |

## Fuera del MVP (backlog)

- Retos con racha y puntos (fase 6, después del MVP).
- Mapa de áreas naturales, puntos de reciclaje y calidad del aire (fase 7).
- Panel de administración (fase 8).
- Pagos, app móvil nativa, machine learning.
- Playwright (se agrega cuando haya flujos críticos).
- OpenAPI/Swagger (cuando la API se estabilice).

## Supuestos y pendientes

- **Público objetivo:** personas de cualquier país interesadas en el medio ambiente, sin conocimientos técnicos.
- **Factores de emisión:** DESNZ (transporte y residuos), Ember (energía por país) y Poore & Nemecek vía Our World in Data (alimentación). Ver [docs/factores/README.md](factores/README.md).
- **Proveedor de email:** Resend (plan gratuito). Ver [ADR 0004](adr/0004-proveedor-email-resend.md).
- **Dominio:** pendiente de compra. Sin dominio, el despliegue usa el proxy `/api` desde Vercel (ver [ADR 0002](adr/0002-autenticacion-jwt-cookie-httponly.md)).
- **Repositorio:** privado hasta que el autor decida publicarlo ([ADR 0005](adr/0005-repositorio-privado.md)).
- **Duración:** las estimaciones de fase se revisan al empezar cada una; no dependen de horas semanales fijas.

## Criterio de terminado del MVP

- Todas las funciones de la tabla anterior operan en local con Docker Compose.
- Pruebas y lint pasan en CI.
- Cobertura de la lógica de negocio ≥ 80%.
- Sin incidentes de seguridad conocidos (revisión OWASP Top 10 básica en fase 5 y 9).
