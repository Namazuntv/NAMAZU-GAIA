# ADR 0003: Fuentes de factores de emisión

**Estado:** aceptada (con una licencia pendiente)

## Contexto

La calculadora necesita factores por categoría y, cuando existan, por país. Las fuentes deben ser gratuitas, con licencia que permita uso y atribución.

## Decisión

| Categoría             | Fuente                                       | Motivo                                                                        |
| --------------------- | -------------------------------------------- | ----------------------------------------------------------------------------- |
| Transporte y residuos | DESNZ GHG Conversion Factors 2026            | Licencia OGL v3.0, actualización anual, una sola fuente para dos categorías   |
| Energía               | Ember Yearly Electricity Data                | CC BY 4.0, cobertura de más de 200 áreas por país                             |
| Alimentación          | Poore & Nemecek (2018) vía Our World in Data | Único dataset global abierto por producto alimenticio; **licencia pendiente** |

- En el MVP, la diferenciación por país es real solo en energía. Transporte, residuos y alimentación usan factores globales, y la app lo indica.
- Ember publica intensidad de emisiones de producción (mix doméstico), no de consumo. Se documenta en la interfaz.
- Se descartaron IEA (datos completos de pago) y EPA (solo Estados Unidos).

## Consecuencias

- Cada factor guarda `source`, `sourceYear`, `license` y `licenseStatus`.
- El despliegue público queda bloqueado hasta verificar la licencia de Poore & Nemecek.
