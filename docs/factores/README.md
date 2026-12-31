# Fuentes de factores de emisión

Cada factor guardado en la base de datos conserva su fuente, año de vigencia y licencia, como exige el modelo de datos del plan.

## Resumen

| Categoría    | Fuente                                                               | Versión usada                     | Licencia                     | Cobertura                                                                 | Estado                              |
| ------------ | -------------------------------------------------------------------- | --------------------------------- | ---------------------------- | ------------------------------------------------------------------------- | ----------------------------------- |
| Transporte   | DESNZ (antes Defra), GHG Conversion Factors for Company Reporting    | 2026, flat format v1.2 (revisado) | Open Government Licence v3.0 | Global (factores publicados para Reino Unido, aplicables como referencia) | Incluida                            |
| Residuos     | DESNZ, categoría "Waste disposal"                                    | 2026                              | OGL v3.0                     | Global                                                                    | Incluida                            |
| Energía      | Ember, Yearly Electricity Data (generación, intensidad de emisiones) | Datos hasta 2025                  | CC BY 4.0                    | Más de 200 áreas, por país                                                | Incluida                            |
| Alimentación | Poore & Nemecek (2018), publicado por Our World in Data              | Sin versión fija                  | Ambigua (ver abajo)          | Global, por producto                                                      | **Pendiente de verificar licencia** |

## Atribución obligatoria

- **DESNZ:** "Contains public sector information licensed under the Open Government Licence v3.0. Source: UK Government GHG Conversion Factors for Company Reporting 2026 (DESNZ)."
- **Ember:** "Source: Ember, Yearly Electricity Data (CC BY 4.0)."
- **Poore & Nemecek:** "Poore, J. & Nemecek, T. (2018). Reducing food's environmental impacts through producers and consumers. Science 360(6392)." Mostrar solo cuando la licencia quede verificada.

## Cómo se obtienen los datos

El script `apps/server/scripts/build-factors.ts` descarga las fuentes, las filtra y genera `apps/server/src/modules/carbon/data/emission-factors.seed.json`. Ese archivo JSON es lo que se versiona. Los archivos originales no se versionan (Ember pesa ~16 MB).

## Reglas de uso

1. Si no hay factor para el país, se usa el factor `GLOBAL` y el resultado lo indica.
2. Un cambio de año de fuente crea factores nuevos; no se sobrescriben los anteriores.
3. Ninguna fuente entra en producción sin revisar su licencia (ver [ADR 0003](../adr/0003-fuentes-factores-emision.md)).

## Alimentación: por verificar

Our World in Data publica sus páginas de alimentación bajo CC BY, pero indica que los datos de terceros conservan su licencia original. Antes de publicar, hay que confirmar la licencia del dataset de Poore & Nemecek en el material suplementario del artículo o en su repositorio. Hasta entonces, la categoría alimentación funciona en local con factores marcados como `licenseStatus: "pendiente"`, y el despliegue público queda bloqueado por este punto.
