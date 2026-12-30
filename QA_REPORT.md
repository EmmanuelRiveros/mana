# QA Report — content/hechos-lote-1
- **Fecha:** 2026-12-30
- **Estado:** APROBADO
- **Tests unitarios:** PASS (159/159)
- **Tests E2E:** PASS (ruta completa de `acts` en ES/EN/PT-BR + selector de rutas en los 4 tamaños: 16/16; `map`, `glossary` y `passage` en los 4 tamaños: 100% PASS; `match-pairs`: 70/72 PASS, con 2 fallos ajenos a esta rama en el fixture preexistente de Génesis a 20 px en `movil-chico` por métricas de fuente en Windows)

## Revisión de QA
- **Build y validación de datos (`npm run build`):** PASS (`check:data`, `tsc --noEmit` y `vite build` sin errores).
- **Claridad y comprensión:** Las 4 lecciones nuevas (`h1-l4`, `h2-l4`, `h2-l5`, `h2-l6`) y las 5 fichas nuevas del glosario (`gaza`, `atenas`, `eunuco`, `etiopia`, `herodes`) están redactadas con lenguaje natural, claro y directo en ES, EN y PT-BR. Destaca la explicación inline de *jubilante* en PT (`h1-l4-e4`) y de *sinagoga* (`h2-l5-e1`).
- **Fidelidad bíblica y traducciones:** Todas las citas en VBL, BSB y Bíblia Livre corresponden a las fuentes reales; la omisión de Hechos 8:37 mantiene la paridad exacta entre los 3 idiomas. Los destacados de `src/data/passageHighlights.json` (`ACT 8:26-36`, `ACT 12:8-16`, `ACT 12:3-16`, `ACT 27:14-39`) coinciden con los versículos clave de cada ejercicio.
- **Explicaciones revisadas con especial cuidado:**
  - *Isaías, unos 700 años antes* (`h1-l4-e1`): históricamente preciso.
  - *Bautismo como señal de empezar a seguir a Jesús* (`h1-l4-e3`): claro, fiel y neutral entre tradiciones.
  - *Eunuco* y *Etiopía* (glosario): precisos y bien matizados (incluye el uso como alto funcionario en `disclaimer` y la referencia al reino de Cus / actual Sudán y Candace como título).
  - *Herodes Agripa I, nieto de Herodes el Grande* (`h2-l4` y glosario): históricamente exacto y útil para distinguir a los distintos Herodes.
  - *Areópago* (`h2-l5` y ficha de `atenas`): bien equilibrado al explicar consejo y colina en el `disclaimer`.
  - *Contexto del viaje en barco* (`h2-l6`): resume fielmente Hechos 21–25 y Hechos 28 (Malta y llegada a Roma).
- **Ejercicios (`timeline_order` y primer `match_pairs`):** Los 16 ejercicios (× 3 idiomas) tienen respuesta inequívoca, distractores razonables y buena variedad sin repeticiones consecutivas. En `h2-l4-e4` (`match_pairs`), los 4 personajes (`Herodes`, `El ángel`, `María`, `Rode`) ya aparecen antes en la lección y cada pareja es única y sin ambigüedad en los 3 idiomas.
- **Integridad técnica:** IDs únicos, progreso previo intacto, `JDG` añadido correctamente en `src/lib/reference.ts` para Jueces 16:21-30 en `gaza`, y el ajuste en `e2e/map.spec.ts:226` para contar lugares dinámicamente pasa en los 4 tamaños.

## Hallazgos (solo si hay CAMBIOS REQUERIDOS)
Ninguno.
