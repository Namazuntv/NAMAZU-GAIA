# ADR 0002: Autenticación con JWT de acceso corto y refresh token en cookie httpOnly

**Estado:** aceptada

## Contexto

Hay que mantener la sesión sin exponer tokens de larga duración a JavaScript. El front y la API se despliegan en subdominios distintos, o en servicios distintos si no hay dominio propio.

## Decisión

- **Access token** JWT con vida corta (15 minutos), enviado en cabecera `Authorization`. Se guarda solo en memoria del cliente.
- **Refresh token** opaco de 256 bits, en cookie `httpOnly`, `Secure` y `SameSite=Strict` (o `Lax` si el front y la API están en dominios distintos sin proxy). Se guarda en base de datos como hash SHA-256 y se **rota** en cada uso.
- Logout revoca el refresh token activo.
- Regla de cookies: `app.` y `api.` bajo el mismo dominio base. Si no hay dominio propio, el front reenvía `/api` al backend desde Vercel (proxy), así la cookie es de primera parte.

## Consecuencias

- Un robo de access token dura como máximo 15 minutos.
- La rotación del refresh token permite detectar reutilización (se revoca la familia completa si se reutiliza un token ya rotado; implementado en fase 2).
- Requiere guardar refresh tokens en MongoDB.

## Referencias

- Plan del proyecto, sección 10 (Seguridad) y sección 4 (Arquitectura).
