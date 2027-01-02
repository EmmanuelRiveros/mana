# Maná

App en español, inglés y portugués brasileño para aprender la Biblia en sesiones de 2 a 5 minutos. El plan completo está en [SPEC.md](SPEC.md).

**Estado: MVP completo (Fase 4).** Se pueden jugar 7 rutas, una por libro de la Biblia, con 12 unidades y 52 lecciones, y el Versículo del Día, con 6 tipos de ejercicio. También guarda los versículos desbloqueados y tiene un perfil con logros. La app se puede instalar, funciona sin conexión después de la primera visita y se actualiza sola. Si te quedas sin vidas, una práctica corta devuelve una. La app sigue el idioma del dispositivo y se puede cambiar en Perfil. En Perfil también se elige la velocidad de lectura y se exporta o importa el progreso en un archivo. Para empezar de cero, usa «Reiniciar progreso».

## Usarlo

Hace falta Node 22.12 o posterior.

```bash
npm install
npm run dev      # abre la app en desarrollo
npm run build    # comprueba los datos y los tipos, y compila
npm test         # prueba las reglas de los datos, el progreso y el versículo del día
npm run test:e2e # juega la app completa en Chrome, en 4 tamaños de pantalla
```

## Dónde está cada cosa

| Archivo                      | Qué contiene                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `src/types/lesson.ts`        | La forma de unidades, lecciones, versículos y ejercicios                         |
| `src/data/routes.json`       | Las 7 rutas, una por libro, y las unidades de cada una                           |
| `src/data/units.json`        | 12 unidades, con entre 1 y 6 lecciones cada una                                  |
| `src/data/dailyVerses.json`  | 30 versículos diarios                                                            |
| `src/data/achievements.json` | Los 6 logros y la regla de cada uno                                              |
| `src/data/about.json`        | Textos y créditos de la pantalla «Acerca de»                                     |
| `src/data/artworks.json`     | Los cuadros: imagen, autor, año, fuente y licencia                               |
| `src/data/artworkTexts.json` | Título, texto alternativo, pasaje y nota de cada cuadro                          |
| `src/data/glossary.json`     | El glosario: lugares, palabras clave y notas históricas                          |
| `src/data/en/`               | Los mismos archivos en inglés, menos `artworks.json` y los del mapa              |
| `src/data/pt/`               | Los mismos archivos en portugués brasileño, menos `artworks.json` y los del mapa |
| `src/data/map.json`          | Los contornos del mapa, de Natural Earth 1:10m. Lo genera `npm run import:map`   |
| `src/data/mapWaters.json`    | Los nombres de mares, lagos y ríos en cada idioma                                |
| `src/lib/bibleMap.ts`        | La proyección del mapa y dónde va el nombre de cada lugar                        |
| `src/i18n/`                  | Textos de menús, botones y mensajes en cada idioma                               |
| `src/lib/progress.ts`        | Reglas de racha, vidas, XP y desbloqueo                                          |
| `src/lib/continueLesson.ts`  | A qué lección lleva el botón fijo de Aprender y qué se guarda de una a medias    |
| `src/lib/matchPairs.ts`      | Qué pasa al tocar cada ficha en «Emparejar parejas»                              |
| `src/lib/guidePlacement.ts`  | Dónde se coloca la tarjeta de la guía rápida                                     |
| `src/lib/heartPractice.ts`   | Qué ejercicios salen en la práctica para recuperar una vida                      |
| `src/components/Mascot.tsx`  | La paloma y sus 4 estados                                                        |
| `src/lib/glossary.ts`        | Qué palabras se subrayan en las lecciones y cómo se busca en «Explorar»          |
| `src/lib/unitThemes.ts`      | Colores de cada `colorTheme`                                                     |
| `src/lib/motion.ts`          | Duración y forma de las animaciones                                              |
| `src/lib/sounds.ts`          | Los 3 sonidos, generados al momento                                              |
| `src/lib/speech.ts`          | La lectura en voz alta: el audio grabado o la voz del dispositivo                |
| `src/lib/progressFile.ts`    | La copia del progreso: qué lleva el archivo y cómo se comprueba al importarlo    |
| `src/lib/appUpdate.ts`       | Cuándo se instala una versión nueva                                              |
| `src/lib/report.ts`          | El mensaje de «Enviar sugerencia o reportar un error»                            |
| `src/lib/reference.ts`       | Cómo se entiende una cita y los nombres de los libros en cada idioma             |
| `scripts/passages.ts`        | Qué pasajes se extraen de las Biblias y qué deben cumplir                        |
| `scripts/content-rules.ts`   | Las reglas que debe cumplir el contenido                                         |
| `sources/`                   | La VBL, la BSB y la BLIVRE completas, para comprobar citas. No entran en la app  |

## Ponerla en internet

El proyecto está preparado para Vercel, que da la dirección con HTTPS que piden los teléfonos para instalar la app. Hay dos formas:

- **Desde esta carpeta:** ejecuta `npx vercel`, entra en tu cuenta y acepta lo que propone. Eso crea una versión de prueba; `npx vercel --prod` publica la definitiva.
- **Desde GitHub:** sube el proyecto a un repositorio e impórtalo en https://vercel.com/new. Después, cada cambio en la rama principal se publica solo.

No hay que configurar nada: `vercel.json` ya lo indica. Si al compartir un enlace no sale la imagen, comprueba que el proyecto tenga activado «Enable access to System Environment Variables», porque de ahí sale el dominio.

Para usar otro alojamiento, `npm run build` deja la app en `dist/` y se sube tal cual.

Al publicar una versión nueva, cada teléfono la descarga al abrir la app o volver a ella. Se instala sola, y si hay una lección abierta espera a que termine.

Los íconos y la imagen para compartir salen de la paloma. Si la cambias, repítelos con `npm run make:icons`.

## Recibir sugerencias y errores

En Perfil y dentro de cada práctica se puede preparar un aviso y copiarlo para mandarlo por cualquier chat. Funciona sin configurar nada. Si además quieres un botón que abra un formulario o el correo, define una de estas variables, o las dos, en Vercel (Settings → Environment Variables) y vuelve a publicar:

- `VITE_FEEDBACK_URL`: la dirección de un formulario, por ejemplo de Google Forms o Tally.
- `VITE_FEEDBACK_EMAIL`: el correo que recibe los avisos.

Para probarlas en tu equipo, copia `.env.example` como `.env.local`. Quien use la app puede ver ese correo, así que mejor que no sea el personal.

## Añadir contenido

Edita los JSON y ejecuta `npm run check:data`. Si una cita no coincide con la VBL, la BSB o la BLIVRE, falta una respuesta o un campo está mal escrito, dice en qué ejercicio está el error. Una unidad nueva también tiene que ir en una ruta, en `src/data/routes.json`: la del libro de sus versículos principales, porque cada ruta es un solo libro. Para citar un libro nuevo, añádelo a `BOOK_NAMES` en `src/lib/reference.ts`. Si cambias una cita, ejecuta antes `npm run extract:passages`.

Todo lo que añadas en español hay que añadirlo también en `src/data/en/` y `src/data/pt/`, con los mismos `id` y en el mismo orden. Si falta algo, `npm run check:data` lo dice.

## Añadir una entrada al glosario

Añádela en `src/data/glossary.json`, `src/data/en/glossary.json` y `src/data/pt/glossary.json`, con el mismo `id`. En `terms` van todas las formas que se deben subrayar, tal como se escriben: plurales, mayúsculas y acentos. Si una de ellas sale en alguna frase con otro sentido, pon esa frase en `exceptions`. `npm run check:data` avisa si falta algo, si un pasaje no existe o si una lección de `relatedLessons` no nombra la palabra.

Un lugar lleva además `coords` (latitud y longitud, comprobadas en una fuente) y `mapRegion`: `"holy_land"` o `"near_east"`. Si su sitio exacto se discute, `coordsNote` dice qué marca el punto. `routeRef` es opcional y une dos lugares del mismo mapa, con la distancia por el camino y, si está documentado, el desnivel.

## Pasajes que se leen al tocar una cita

Están en `public/passages/`, y salen de `sources/`. No los edites a mano. Si cambias la cita de una lección o de un ejercicio:

```bash
npm run extract:passages
```

Para destacar versículos en un pasaje largo, añádelos a `src/data/passageHighlights.json` y ejecuta lo mismo. Vale para los 3 idiomas. Si los pasajes ya estaban publicados, sube el número de su caché (`mana-passages-3`) en `vite.config.ts`.

## Añadir un cuadro

1. Busca una pintura que muestre la escena del pasaje y comprueba en su página oficial que está en el dominio público o es CC0.
2. Guárdala en `public/art/{id}.webp`, a unos 800 o 1000 px de ancho y con calidad 75 a 80. Si en la galería la miniatura no se entiende, añade un detalle en `{id}-mini.webp`, de 288 × 288 px, y ponlo en `thumbnailSrc`.
3. Añade su ficha a `src/data/artworks.json` y sus textos al `artworkTexts.json` de cada idioma. `scene` dice qué pasaje muestra y se ve al ampliarlo; `matchNote` es solo para quien edita.
4. Pon `artworkId` y `artworkPlacement` en los 3 `units.json`: `"intro"` en una lección o `"after_answer"` en un ejercicio. Con eso ya sale en Explorar → Cuadros.

Si falta algo, `npm run check:data` lo dice. Si cambias una imagen ya publicada, sube el número de su caché (`mana-art-1`) en `vite.config.ts`.

## Generar los audios de lectura

`npm run make:audio` genera en `public/audio/` solo los `.mp3` que falten. Los textos sin audio se leen con la voz del dispositivo, así que se puede hacer poco a poco:

```bash
npm run make:audio -- --dry-run                      # dice cuáles faltan
npm run make:audio -- --lang es --units u1 --daily 3 # una unidad y los 3 primeros versículos diarios
npm run make:audio                                   # todo lo que falte, en los idiomas con voz
```

Un idioma nuevo no tiene audios al principio: `make:audio` se lo salta hasta que su voz esté en `scripts/voice/{idioma}.wav`, con su texto en `{idioma}.txt`.

Hace falta `ffmpeg` y, en `audio-test/` (o en la carpeta que diga `MANA_TTS_DIR`), [qwentts.cpp](https://github.com/ServeurpersoCom/qwentts.cpp) compilado con sus modelos de Qwen3-TTS 1.7B Base. La voz de cada idioma se copia de `scripts/voice/{idioma}.wav`, que también es sintética, con su texto al lado.

- **Si una palabra suena mal:** añade cómo se pronuncia en `scripts/pronunciation.ts`. No cambia lo que se ve en la app.
- **Si cambias un texto o una pronunciación:** borra su `.mp3` y vuelve a generarlo. Quien ya lo haya escuchado puede seguir oyendo el anterior hasta 90 días, salvo que cambies el nombre de la caché (`cacheName`) en `vite.config.ts`.

## Añadir un idioma

1. Añade su código y su nombre en `src/i18n/index.ts`, y sus textos en un archivo como `src/i18n/en.ts`.
2. Crea su carpeta en `src/data/` con los mismos 6 archivos que `src/data/en/` y añádela en `src/data/index.ts`.
3. Pon una voz de referencia y su texto en `scripts/voice/`, y su nombre en `TTS_LANGUAGES` (`scripts/make-audio.ts`).
4. Guarda una Biblia de uso libre en `sources/`, añade los nombres de los libros a `BOOK_NAMES` y pon su carpeta y su Biblia en `EDITIONS` (`scripts/check-data.ts`), en `SOURCES` (`scripts/extract-passages.ts`) y en `TRANSLATIONS` (`scripts/passages.ts`).

## Añadir un tipo de ejercicio

1. Define su tipo en `src/types/lesson.ts`.
2. Crea su componente en `src/components/exercises/`. Recibe `exercise`, `checked` y `onAnswer`.
3. Regístralo en `src/components/lesson/ExerciseView.tsx`.
4. Añade sus campos y su regla en `scripts/content-rules.ts`, y la respuesta que debe coincidir entre idiomas en `getSharedData`.
5. Si aún no lo usa ninguna lección, pruébalo con un ejercicio en `e2e/fixtures/`, como `match_pairs`.

## Texto bíblico

Versión Biblia Libre (VBL) 1.1 beta, © 2022 Jonathan Gallagher, con licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es). Fuente: [eBible.org](https://ebible.org/details.php?id=spavbl). `units.json`, `dailyVerses.json`, `public/passages/es.json` y `sources/vbl.json` contienen texto de la VBL y se comparten con esa misma licencia. En inglés, Berean Standard Bible (BSB), de [dominio público](https://berean.bible/licensing.htm). En portugués, Bíblia Livre (BLIVRE), © Diego Santos, Mario Sérgio y Marco Teles, febrero de 2018, con licencia [CC BY 3.0 BR](https://creativecommons.org/licenses/by/3.0/br/). Fuente: [eBible.org](https://ebible.org/details.php?id=porbr2018). Los cambios respecto del original y los demás créditos están en la sección 9 del SPEC.
