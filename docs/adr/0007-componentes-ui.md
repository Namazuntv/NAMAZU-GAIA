# ADR 0007: Componentes de interfaz con Tailwind y componentes propios

**Estado:** aceptada

## Contexto

El plan indica Tailwind CSS con shadcn/ui. shadcn/ui es un conjunto de componentes que se copian al proyecto desde su CLI, y requiere una configuración inicial de Radix y de alias de importación.

## Decisión

Tailwind CSS v4 con tokens de color en variables CSS (modo claro y oscuro, según la sección 7 del plan). Los componentes básicos (botón, campo, tarjeta, pestañas) se escriben en `apps/client/src/components/ui/`, con la misma convención de nombres que shadcn/ui, para poder migrar después.

## Consecuencias

- Menos dependencias y menos configuración en la fase 1.
- Si se quiere shadcn/ui completo más adelante, basta con reemplazar los componentes de `components/ui/`.
