# QA Report — content/lote-1
- **Fecha:** 2026-12-28
- **Estado:** APROBADO
- **Tests unitarios:** PASS (145/145)
- **Tests E2E:** PASS (678/680 en verde, 1 skipped; 1 fallo preexistente y ajeno a esta rama en `e2e/map.spec.ts:217` en `movil-chico`: `"Jerusalén pisa MarMuerto"`, archivos de mapa no modificados en este lote)

## Revisión de QA
- **Build y validación de datos (`npm run build`):** PASS (`check:data`, `tsc --noEmit` y `vite build` sin errores).
- **Claridad y comprensión:** Las 5 lecciones nuevas (`g1-l4`, `g1-l5`, `g2-l4`, `g2-l5`, `g2-l6`) son claras, directas y con lenguaje natural en ES, EN y PT-BR. Conceptos como *ofrenda*, *zigurats*, *primogénito*, *faraón* y *Betel* quedan explicados en contexto, y *Egipto* se enlazó a `g2-l6` en el glosario de los 3 idiomas.
- **Fidelidad bíblica y traducciones:** Todas las citas en VBL, BSB y Bíblia Livre corresponden a las fuentes reales; los 2 ajustes de `scripts/passages.ts` (`GEN 27:25` y `GEN 27:31`) solo añaden espacios faltantes en la VBL sin alterar palabras. Los destacados de `src/data/passageHighlights.json` coinciden con los versículos clave de cada pasaje largo.
- **Explicaciones revisadas con especial cuidado:**
  - *Zigurats* y *poca piedra en Mesopotamia* (`g1-l5`): históricamente y geográficamente precisas, redactadas sin atribuir el término «zigurat» al texto bíblico.
  - *Parecido de «Babel» con «confundir»* (`g1-l5-e4`): fiel al juego de palabras hebreo de Génesis 11:9 (*Babel* / *balal*).
  - *Valor de la bendición paterna* (`g2-l4-e4`): fiel a Génesis 27:33-35 y al contexto del relato.
  - *«Unos veinte años» de José* (`g2-l6-e3`): coherente con la cronología de Génesis (17 años al ser vendido en Gn 37:2, 30 años ante el faraón en Gn 41:46, más 7 años de abundancia en Gn 41:53-54 = 20–21 años).
- **Ejercicios y `timeline_order`:** Los 20 ejercicios (× 3 idiomas) tienen una sola respuesta inequívoca, distractores razonables, variedad sin repetición consecutiva y secuencias cronológicas defendibles con aviso *near-miss* verificado.
- **Integridad técnica:** IDs únicos, progreso previo conservado y rutas/contadores coherentes.

## Hallazgos (solo si hay CAMBIOS REQUERIDOS)
Ninguno.
