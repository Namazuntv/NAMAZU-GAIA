# Mapa y datos ambientales (fase 7)

Estado: la infraestructura del mapa y de la calidad del aire está lista. Dos de los tres elementos de la fase quedan bloqueados por decisiones o accesos que dependen de una persona.

## Entregado

- **Mapa en `/mapa`** con [Leaflet](https://leafletjs.com/) (licencia BSD-2-Clause). Muestra las áreas naturales **publicadas** que tienen ubicación. Cada marcador se acompaña de una lista accesible con el mismo contenido, porque el mapa por sí solo no lo es para lectores de pantalla.
- **Campo `location` opcional** en las fichas de área natural (`{ lat, lng }`, WGS84). Las fichas existentes siguen siendo válidas sin ubicación.
- **Calidad del aire en `GET /api/air-quality?lat=&lng=`**: interfaz `AirQualitySource`, caché en servidor de 15 minutos, coordenadas redondeadas a dos decimales (unos 1,1 km) antes de consultar la fuente y caché acotada a 1000 entradas. Sin fuente configurada responde `{ "available": false, "reading": null }` y no hace ninguna petición externa.

## Bloqueado: teselas del mapa (decisión pendiente)

El fondo del mapa sale de `VITE_TILE_URL` (y su atribución de `VITE_TILE_ATTRIBUTION`). No hay valor por defecto a propósito:

- Los tiles públicos de OpenStreetMap tienen política de uso propia: no admiten uso intensivo, exigen atribución ("© OpenStreetMap contributors") y el navegador debe enviar la cabecera `Referer`. Sirven para desarrollo, no como dependencia de producción.
- Para producción hay que elegir un proveedor de teselas (con clave o con plan gratuito con tope). **Decisión tuya.** Cuando la tengas, basta con poner las dos variables en `.env` y en la configuración de Vercel.

## Bloqueado: puntos de reciclaje (sin fuente verificada)

No se importa nada todavía. Opciones que hay que decidir antes de implementarlo:

1. **OpenStreetMap** (etiqueta `amenity=recycling`, consulta con Overpass). Tiene coordenadas y cobertura, pero la base de datos derivada se rige por ODbL: hay que atribuir y compartir bajo las mismas condiciones. Además, Overpass tiene límites de uso.
2. **Datos abiertos municipales o nacionales** por país. Licencia clara, pero cobertura irregular y un importador distinto por fuente.

## Bloqueado: calidad del aire (sin clave de API)

Evaluación de las dos fuentes que pide el plan (consultada en la documentación pública de cada una):

- **OpenAQ (API v3)**: necesita una clave que se pide gratis en OpenAQ Explorer y se envía en la cabecera `X-API-Key`. Las dos páginas de documentación no coinciden en el orden de las coordenadas (lng,lat frente a lat,lng) y no confirman el radio máximo de la búsqueda por punto. Hay que comprobarlo con una llamada real antes de confiar en los datos. Los endpoints `/v2/latest` están marcados como obsoletos.
- **WAQI (aqicn.org)**: necesita token. Sus términos exigen atribución obligatoria a WAQI y EPA, y el uso por empresas con ánimo de lucro requiere acuerdo previo. La cuota por segundo o por minuto aparece con cifras contradictorias.

**Recomendación:** usar OpenAQ una vez tengas la clave y hayas verificado la forma de las respuestas con una consulta real. No integrar WAQI hasta confirmar sus términos de uso con ellos.

Lo que falta para completarlo: una clave de OpenAQ y una implementación de `AirQualitySource` contra su API, con pruebas que usen respuestas reales guardadas como fixture. La interfaz, la caché y la ruta ya están cubiertas por pruebas.

## Lo que no cambia

- Las áreas siguen entrando solo por revisión humana. Hoy no hay ninguna área publicada con ubicación, así que el mapa muestra su aviso de estado vacío.
- Los datos de calidad del aire no se guardan: la respuesta solo vive en caché durante 15 minutos.
