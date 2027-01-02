# QA Report — content/mateo-lucas-lote-3

- **Fecha:** 2027-01-02
- **Estado:** PENDIENTE DE AUDITORÍA
- **Base:** sale de `content/exodo-lote-2` (`b856a8a`), que también espera auditoría. Hay que publicar antes Éxodo, o las dos juntas.
- **Tests unitarios:** PASS (165/165)
- **Tests E2E:** PASS (983 pasan, 1 omitida, 0 fallan), en una sola corrida sin los audios nuevos. Con los audios se repitieron `speech` y `pwa`: 84 pasan, 0 fallan.
- **Build:** PASS, sin errores ni avisos

## Qué cambia

- **10 lecciones, en su orden cronológico y en ES, EN y PT-BR.** Ningún `id` publicado cambia, y las 42 lecciones anteriores conservan su texto. Mateo y Lucas pasan de 4 a 9 cada uno. En negrita, las nuevas:
  - `mt1`, «Jesús empieza a enseñar»: **`mt1-l1` Los sabios de oriente** (Mateo 2:10), **`mt1-l2` La tentación en el desierto** (4:4), `e1-l3` El Sermón del Monte, `e2-l1` El sembrador.
  - `mt2`, «Del lago a la tumba vacía»: `e2-l3` Los panes, **`mt2-l1` Jesús camina sobre el agua** (14:27), **`mt2-l2` El siervo que no perdonó** (18:27), **`mt2-l3` Los talentos** (25:21), `e3-l3` La resurrección.
  - `lk1`, «Los primeros años de Jesús»: **`lk1-l1` El anuncio a María** (Lucas 1:38), `e1-l1` El nacimiento en Belén, **`lk1-l2` Jesús a los doce años** (2:52).
  - `lk2`, «De camino a la cruz»: `e2-l2` El buen samaritano, **`lk2-l1` Marta y María** (10:41-42), **`lk2-l2` El hijo pródigo** (15:21), **`lk2-l3` Zaqueo** (19:9-10), `e3-l1` La Última Cena, `e3-l2` La crucifixión.
- **Dos secciones por libro.** Nueve lecciones seguidas eran demasiadas para una. Cambian los títulos y las descripciones de las secciones, no los `id` de las lecciones.
- **Glosario:** 4 entradas nuevas: `nazaret` (lugar, con mapa), `belen` (nota), `talento` y `publicano` (términos). Jericó, Jerusalén, Egipto, Pascua y Herodes enlazan las lecciones nuevas.
- **Pasajes:** destacados propuestos en `MAT 2:1-12`, `MAT 4:3-11`, `MAT 14:23-33`, `MAT 18:27-35`, `LUK 2:43-51` y `LUK 15:13-32`. La caché pasa a `mana-passages-3`.
- **Audios:** 330 `.mp3` nuevos, 110 por idioma. No falta ninguno en la app y no cambia ninguno anterior.

## Qué revisar con más cuidado

- **Afirmaciones que no salen de la cita:**
  - `mt1-l1` (contexto): los magos observaban las estrellas; su origen es incierto (Persia, Babilonia o Arabia).
  - `mt1-l2-e3`: Lucas cambia el orden de las dos últimas tentaciones. `mt1-l2-e4`: las tres respuestas vienen del Deuteronomio (8:3, 6:16 y 6:13).
  - `mt2-l1-e2`: solo Mateo cuenta que Pedro caminó sobre el agua.
  - `mt2-l2` y `mt2-l3` (contexto): un talento son unos 6000 denarios, casi 20 años de trabajo. Es el cálculo habitual, no una cifra exacta.
  - `mt2-l3-e2`: enterrar el dinero era una forma común de protegerlo.
  - `lk2-l2` (contexto y e2): qué significa «pródigo», y que un hombre mayor no solía correr en público.
  - `lk2-l3-e2`: el sicomoro es una higuera grande que todavía crece en Jericó. `lk2-l3-e4`: la ley solía pedir menos que cuatro veces (Números 5:7; para una oveja robada, Éxodo 22:1 sí pide cuatro).
- **Setenta veces siete (`mt2-l2-e1`):** la VBL y la Bíblia Livre dicen «setenta veces siete»; la BSB, «seventy-seven times». La explicación de cada idioma menciona la otra lectura.
- **`match_pairs`:** solo en `lk2-l2-e4`, cuatro personajes de El hijo pródigo. El plan también lo proponía en Los talentos, pero ahí la respuesta se adivinaba por el número (cinco talentos, otros cinco).
- **`belen` no lleva punto en el mapa.** Está tan cerca de Jerusalén y Emaús que los nombres se pisaban en todas las pantallas probadas.
- **Versículos elegidos por su texto limpio.** En El hijo pródigo, Lucas 15:20 tiene en la VBL unas comillas que abren y no cierran; por eso la intro usa 15:21, y 15:20 va en un ejercicio.
- **Formato de la Bíblia Livre:** en los pasajes nuevos hay espacios que sobran en la fuente (Mateus 14:31, 18:26 y 18:35, y Lucas 1:29) y unas comillas sin cerrar (Lucas 1:28, que no se muestra). Se dejan como en los pasajes ya publicados.
- **Audios por escuchar a mano.** El transcriptor coincide con el texto en 0,993 (ES y EN) y 0,922 (PT, antes de cambiar tomas). De 30 dudosos se grabaron 3 tomas más y se cambiaron 22. En estos 11 entendió algo distinto en las 4 tomas; puede ser fallo suyo o de la voz:
  - `pt/mt1-l1-e3-statement`: «o menino para adorá-lo» (el más dudoso).
  - `pt/lk2-l3-e1-prompt` y `pt/lk2-l3-e4-prompt`: «Zaqueu».
  - `pt/mt2-l2-verse`: «comovido». `pt/mt2-l3-verse`: «servo bom» y «te porei». `pt/mt2-l1-verse`: «Tende». `pt/mt1-l2-verse`: «viverá».
  - `pt/lk2-l2-context`: «ovelha». `pt/lk1-l1-e1-explanation`: «templo». `pt/mt1-l1-e1-prompt`: «cidade os magos».
  - `es/mt1-l2-e2-statement`: «para tentar».

## Progreso guardado

- Lo completado, el XP y la racha no cambian.
- Quien va a mitad de Mateo o Lucas tiene que hacer las lecciones nuevas que quedaron antes de la suya para abrirla. Siempre hay una abierta.
- Si dejó a medias una lección que ahora tiene delante una nueva sin completar, tendrá que empezarla otra vez.
- `tests/routes.test.ts` suma las 10 a la lista de insertadas y admite varias seguidas.
- En `e2e/books.spec.ts`, la prueba de importar una copia antigua usa ahora El bautismo de Jesús a medias, porque El buen samaritano ya tiene una lección nueva delante.

## Cuadros propuestos (sin agregar)

Commons marca los cuatro como dominio público:

- **Los sabios de oriente:** [_La adoración de los magos_, Rubens](<https://commons.wikimedia.org/wiki/File:Peter_Paul_Rubens_-_The_Adoration_of_the_Magi_(Lyon).jpg>), c. 1617–1618.
- **La tentación en el desierto:** [_Cristo en el desierto_, Iván Kramskói](https://commons.wikimedia.org/wiki/File:Christ_in_the_Wilderness_-_Ivan_Kramskoy_-_Google_Cultural_Institute.jpg), 1872.
- **El anuncio a María:** [_La Anunciación_, Fra Angelico](https://commons.wikimedia.org/wiki/File:La_Anunciaci%C3%B3n,_by_Fra_Angelico,_from_Prado_in_Google_Earth_-_main_panel.jpg), c. 1430. A la izquierda salen Adán y Eva, cubiertos.
- **El hijo pródigo:** [_El regreso del hijo pródigo_, Rembrandt](https://commons.wikimedia.org/wiki/File:Rembrandt_Harmensz_van_Rijn_-_Return_of_the_Prodigal_Son_-_Google_Art_Project.jpg), c. 1668.

## Hallazgos (solo si hay CAMBIOS REQUERIDOS)

_Por completar en la auditoría._
