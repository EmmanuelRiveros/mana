# QA Report — content/lote-1

- **Fecha:** 2026-12-28
- **Estado:** PENDIENTE DE REVISIÓN
- **Tests unitarios:** PASS (145 de 145)
- **Tests E2E:** PARCIAL, sin fallos pendientes (ver «Pruebas»)

> Resumen de quien escribió el lote. El veredicto (`APROBADO` o `CAMBIOS REQUERIDOS`) lo pone el revisor.

## Lecciones nuevas

Ruta «Génesis: Los comienzos», en español (VBL), inglés (BSB) y portugués (Bíblia Livre). Cada una tiene 4 ejercicios.

| `id`    | Lección                     | Pasajes               | Va después de                 | XP  |
| ------- | --------------------------- | --------------------- | ----------------------------- | --- |
| `g1-l4` | Caín y Abel                 | Génesis 4:3-16        | El jardín del Edén            | 10  |
| `g1-l5` | La torre de Babel           | Génesis 11:2-9        | Noé y el arca                 | 15  |
| `g2-l4` | Jacob y Esaú                | Génesis 25:29-34 y 27 | La promesa de un hijo         | 10  |
| `g2-l5` | El sueño de Jacob           | Génesis 28:11-19      | Jacob y Esaú                  | 10  |
| `g2-l6` | José perdona a sus hermanos | Génesis 41, 42 y 45   | José vendido por sus hermanos | 15  |

Entre las cinco usan los 5 tipos de ejercicio. Van en su lugar cronológico, así que los números de los `id` no siguen el orden del mapa: los `id` que ya existían no cambian porque el progreso guardado los usa.

## Otros cambios

- `public/passages/`: los pasajes nuevos, generados con `npm run extract:passages`.
- `scripts/passages.ts`: dos espacios que faltan en la VBL (Génesis 27:25 y 27:31). No cambia ninguna palabra.
- `src/data/passageHighlights.json`: versículos destacados en 4 pasajes largos.
- `glossary.json` (3 idiomas): «Egipto» enlaza también a `g2-l6`.
- `tests/` y `e2e/app.spec.ts`: tres pruebas suponían 6 lecciones en Génesis. Se ajustó la posición o el total, no lo que comprueban.
- `README.md` y `SPEC.md`: el número de lecciones y de espacios corregidos.

## Pruebas

- `npm run build`: sin errores. Incluye la comprobación de citas literales y de paridad entre idiomas.
- E2E, ruta de Génesis completa: PASS en 3 idiomas y 4 tamaños de pantalla.
- E2E, resto de las pruebas: PASS en el tamaño `movil` (155). Las otras rutas completas y los otros tamaños no se corrieron enteros.

## Para tener en cuenta

- Las lecciones nuevas no tienen audio grabado en ningún idioma. Mientras tanto las lee la voz del dispositivo.
- Quien ya pasó de esos puntos conserva su progreso y verá las lecciones nuevas como disponibles. Si aún no terminó la ruta, tendrá que hacer la nueva para abrir la siguiente.
- Explicaciones que no salen del pasaje citado y conviene revisar: los zigurats, la poca piedra de Mesopotamia, el parecido de «Babel» con «confundir», el valor de la bendición paterna y los «unos veinte años» de José.
