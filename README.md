# Maná

App en español e inglés para aprender la Biblia en sesiones de 2 a 5 minutos. El plan completo está en [SPEC.md](SPEC.md).

**Estado: MVP completo (Fase 4).** Se pueden jugar 2 rutas, con 5 unidades y 15 lecciones, y el Versículo del Día, con los 5 tipos de ejercicio. También guarda los versículos desbloqueados y tiene un perfil con logros. La app se puede instalar, funciona sin conexión después de la primera visita y se actualiza sola. Si te quedas sin vidas, una práctica corta devuelve una. La app sigue el idioma del dispositivo y se puede cambiar en Perfil. Para empezar de cero, usa «Reiniciar progreso» en Perfil.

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

| Archivo                      | Qué contiene                                                         |
| ---------------------------- | -------------------------------------------------------------------- |
| `src/types/lesson.ts`        | La forma de unidades, lecciones, versículos y ejercicios             |
| `src/data/routes.json`       | Las 2 rutas y las unidades de cada una                               |
| `src/data/units.json`        | 5 unidades, con 3 lecciones cada una                                 |
| `src/data/dailyVerses.json`  | 30 versículos diarios                                                |
| `src/data/achievements.json` | Los 6 logros y la regla de cada uno                                  |
| `src/data/about.json`        | Textos y créditos de la pantalla «Acerca de»                         |
| `src/data/en/`               | Los mismos 5 archivos en inglés                                      |
| `src/i18n/`                  | Textos de menús, botones y mensajes en cada idioma                   |
| `src/lib/progress.ts`        | Reglas de racha, vidas, XP y desbloqueo                              |
| `src/lib/heartPractice.ts`   | Qué ejercicios salen en la práctica para recuperar una vida          |
| `src/components/Mascot.tsx`  | La paloma y sus 4 estados                                            |
| `src/lib/unitThemes.ts`      | Colores de cada `colorTheme`                                         |
| `src/lib/motion.ts`          | Duración y forma de las animaciones                                  |
| `src/lib/sounds.ts`          | Los 3 sonidos, generados al momento                                  |
| `src/lib/appUpdate.ts`       | Cuándo se instala una versión nueva                                  |
| `scripts/content-rules.ts`   | Las reglas que debe cumplir el contenido                             |
| `sources/`                   | La VBL y la BSB completas, para comprobar citas. No entran en la app |

## Ponerla en internet

El proyecto está preparado para Vercel, que da la dirección con HTTPS que piden los teléfonos para instalar la app. Hay dos formas:

- **Desde esta carpeta:** ejecuta `npx vercel`, entra en tu cuenta y acepta lo que propone. Eso crea una versión de prueba; `npx vercel --prod` publica la definitiva.
- **Desde GitHub:** sube el proyecto a un repositorio e impórtalo en https://vercel.com/new. Después, cada cambio en la rama principal se publica solo.

No hay que configurar nada: `vercel.json` ya lo indica. Si al compartir un enlace no sale la imagen, comprueba que el proyecto tenga activado «Enable access to System Environment Variables», porque de ahí sale el dominio.

Para usar otro alojamiento, `npm run build` deja la app en `dist/` y se sube tal cual.

Al publicar una versión nueva, cada teléfono la descarga al abrir la app o volver a ella. Se instala sola, y si hay una lección abierta espera a que termine.

Los íconos y la imagen para compartir salen de la paloma. Si la cambias, repítelos con `npm run make:icons`.

## Añadir contenido

Edita los JSON y ejecuta `npm run check:data`. Si una cita no coincide con la VBL o la BSB, falta una respuesta o un campo está mal escrito, dice en qué ejercicio está el error. Una unidad nueva también tiene que ir en una ruta, en `src/data/routes.json`. Para citar un libro nuevo, añádelo a `BOOK_NAMES` en `scripts/content-rules.ts`.

Todo lo que añadas en español hay que añadirlo también en `src/data/en/`, con los mismos `id` y en el mismo orden. Si falta algo, `npm run check:data` lo dice.

## Añadir un idioma

1. Añade su código y su nombre en `src/i18n/index.ts`, y sus textos en un archivo como `src/i18n/en.ts`.
2. Crea su carpeta en `src/data/` con los 5 archivos y añádela en `src/data/index.ts`.
3. Guarda una Biblia de uso libre en `sources/`, añade los nombres de los libros a `BOOK_NAMES` y comprueba el idioma en `scripts/check-data.ts`.

## Añadir un tipo de ejercicio

1. Define su tipo en `src/types/lesson.ts`.
2. Crea su componente en `src/components/exercises/`. Recibe `exercise`, `checked` y `onAnswer`.
3. Regístralo en `src/components/lesson/ExerciseView.tsx`.
4. Añade sus campos y su regla en `scripts/content-rules.ts`.

## Texto bíblico

Versión Biblia Libre (VBL) 1.1 beta, © 2022 Jonathan Gallagher, con licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es). Fuente: [eBible.org](https://ebible.org/details.php?id=spavbl). `units.json`, `dailyVerses.json` y `sources/vbl.json` contienen texto de la VBL y se comparten con esa misma licencia. En inglés, Berean Standard Bible (BSB), de [dominio público](https://berean.bible/licensing.htm). Los cambios respecto del original y los demás créditos están en la sección 9 del SPEC.
