# Wireframes (descripción de pantallas)

Versión textual de las pantallas del MVP. Sirve de guía para la implementación; no sustituye un diseño visual.

## Navegación global

```
[Logo NAMAZU-GAIA]  Calculadora  Historial  Biblioteca  |  [ES | EN]  [Tema]  [Perfil / Entrar]
```

- Versión móvil: menú hamburguesa.
- Idioma y tema visibles en todas las pantallas.

## 1. Inicio (`/`)

- Encabezado y descripción breve de la misión.
- Tres tarjetas: "Calcula tu huella", "Revisa tu historial", "Explora la naturaleza".
- Botón principal: "Empezar" (lleva a registro si no hay sesión, o a la calculadora si la hay).

## 2. Registro (`/registro`) y login (`/entrar`)

- Campos: nombre, correo, contraseña (registro); correo y contraseña (login).
- Enlace "¿Olvidaste tu contraseña?".
- Estado de carga visible: el API gratuito puede tardar en responder tras reposo.
- Mensajes de error asociados a cada campo (`aria-describedby`).

## 3. Recuperar contraseña (`/recuperar`) y restablecer (`/restablecer?token=…`)

- Un campo de correo; mensaje neutro ("si la cuenta existe, enviamos un enlace").
- Pantalla de nueva contraseña con confirmación.

## 4. Perfil (`/perfil`)

- Datos: nombre, correo (solo lectura), país de residencia (selector ISO).
- Preferencias: idioma, tema.
- Zona de cuenta: exportar datos (descarga JSON), borrar cuenta (con confirmación escrita).

## 5. Calculadora (`/calculadora`)

- Pestañas por categoría: Transporte, Energía, Alimentación, Residuos.
- Cada pestaña tiene campos numéricos con unidad visible (km, kWh, kg, etc.).
- Panel de resultado en vivo: total en kg CO₂e y desglose por categoría.
- Aviso cuando se usa factor global: "No hay datos de tu país; usamos el promedio global".
- Botón "Guardar cálculo" (requiere sesión).

## 6. Historial (`/historial`)

- Gráfica de línea: evolución del total mensual en kg CO₂e (Recharts).
- Tabla con fecha, categoría y total de cada cálculo, con botón de detalle.
- Estado vacío con llamada a la acción hacia la calculadora.

## 7. Biblioteca natural (`/biblioteca`)

- Campo de búsqueda y filtros: tipo (ecosistema, especie, área protegida) y región.
- Listado en tarjetas con nombre, tipo y región.
- Ficha (`/biblioteca/:tipo/:slug`): descripción, amenazas, estado de conservación (especies), fuentes con enlace y fecha de revisión.
- Selector de idioma respeta la versión `es` o `en` de la ficha.

## 8. Privacidad y términos (`/privacidad`, `/terminos`)

- Texto en español e inglés. Enlace desde el pie de página.

## Estados comunes

- **Carga:** esqueleto (skeleton) en listados y gráficas.
- **Error de red:** mensaje y botón de reintento.
- **Sin resultados:** mensaje con sugerencia de cambiar filtros.

## Accesibilidad (aplica a todas)

- Un solo `h1` por pantalla, saltos de encabezado lógicos.
- Navegación completa por teclado y foco visible.
- Contraste AA en modo claro y oscuro.
- Gráficas con tabla alternativa.
