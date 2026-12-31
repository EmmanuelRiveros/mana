# QA Report — content/exodo-lote-2
- **Fecha:** 2026-12-30
- **Estado:** PENDIENTE DE AUDITORÍA
- **Tests unitarios:** PASS (165/165)
- **Tests E2E:** PASS (931 pasan, 1 omitida, 0 fallan). Se corrieron por partes durante el trabajo. Después del último cambio (separar el archivo de lecciones en el build) se repitieron 236: sin conexión, libros, continuar, glosario y parejas.
- **Build:** PASS, sin errores ni avisos

## Qué cambia
- **3 lecciones de Éxodo, en su orden cronológico y en ES, EN y PT-BR.** Ningún `id` publicado cambia. Éxodo pasa de 6 a 9 lecciones:
  - `u1`: **`u1-l4` Moisés en el río** (Éxodo 2:10), `u1-l1` La zarza, **`u1-l5` Las plagas** (Éxodo 7:20), `u1-l2` La Pascua, `u1-l3` El mar.
  - `u2`: `u2-l1` El maná, **`u2-l4` Agua de la roca** (Éxodo 17:7), `u2-l2` El Sinaí, `u2-l3` El becerro.
- **Glosario:** 3 entradas nuevas: `plagas` (término), `nilo` y `meriba` (notas históricas). Egipto, Sinaí, maná y arca de Noé enlazan las lecciones nuevas.
- **Pasajes:** destacados propuestos en `EXO 2:3-10` (3, 5, 9, 10), `EXO 7:21-25` (21, 24) y `EXO 8:6-24` (6, 17, 22, 24). En la VBL se separan 3 palabras pegadas en la fuente (Éxodo 2:7, 2:9 y 8:16), sin cambiar ninguna.
- **Caché de pasajes:** pasa a `mana-passages-2`. Con la anterior, un teléfono que ya hubiera abierto una lección no encontraría las citas nuevas hasta 90 días después.
- **Audios:** 99 `.mp3` nuevos, 33 por idioma. Ninguno anterior cambia.
- **Build:** las lecciones van en su propio archivo (`lessons`). Con las 3 nuevas, el de contenido llegaba a 508 kB y Vite avisaba al pasar de 500.

## Qué revisar con más cuidado
- **Afirmaciones que no salen de la cita:**
  - `u1-l4-e1`: en hebreo, «cesta» es la misma palabra que el arca de Noé (*tevá*).
  - `u1-l4-e2`: suele pensarse que la hermana era Miriam.
  - `u1-l4-e4`: el nombre Moisés se parece al verbo hebreo que significa «sacar».
  - `u1-l5` (contexto): Moisés tiene ochenta años (Éxodo 7:7) y los egipcios honraban la crecida del Nilo como a un dios (Hapi).
  - `u2-l4` (contexto): Masá, «prueba», y Meribá, «discusión».
- **`match_pairs` en `u1-l5-e4`:** 3 plagas de Éxodo 8 con lo que cuenta el relato. Comprobar que cada pareja sea única. En PT la tercera plaga es «piolhos», como en la Bíblia Livre; en ES, «mosquitos», y en EN, «gnats».
- **`plagas`:** el `disclaimer` dice que algunos proponen causas naturales y que el relato las presenta como actos de Dios.
- **`meriba`:** no lleva punto en el mapa porque la ubicación de Refidim se discute. `nilo` tampoco, porque el mapa ya muestra el nombre del río.
- **7 audios para escuchar a mano.** Un transcriptor dudó de estas palabras; no son errores confirmados. En español no hubo dudas.
  - PT: `u1-l4-e1-prompt` («vedou»), `u1-l4-e2-explanation` («Miriã»), `u1-l5-verse` («feriu»), `u1-l5-e4-explanation` («Gósen»), `u2-l4-context` («Massá») y `u2-l4-verse` («Massá e Meribá»).
  - EN: `u2-l4-e4-explanation` («Horeb»).
- **Frase con una errata en la fuente:** la VBL dice «¿Por qué se quejas conmigo?» en Éxodo 17:2. Ninguna lección la cita ni la muestra.

## Progreso guardado
- Lo completado, el XP y la racha no cambian.
- Quien va a mitad de Éxodo tiene que hacer la lección nueva que quede justo antes de la suya para abrirla. Las otras nuevas quedan abiertas y no bloquean.
- Si dejó a medias la zarza, la Pascua o el Sinaí, tendrá que empezar esa lección otra vez.
- `tests/routes.test.ts` exigía que nada abierto se bloqueara al dividir rutas. Ahora admite solo estas 3 lecciones insertadas y comprueba que siempre haya una abierta.

## Cuadros propuestos (sin agregar)
- **Moisés en el río:** *The Finding of Moses*, Paolo Veronese, c. 1581/1582. [National Gallery of Art](https://www.nga.gov/artworks/45-finding-moses) indica dominio público.
- **Agua de la roca:** *Moses Striking the Rock*, Abraham Bloemaert, 1596. [The Met](https://www.metmuseum.org/art/collection/search/435680) indica dominio público.

## Hallazgos (solo si hay CAMBIOS REQUERIDOS)
_Por completar en la auditoría._
