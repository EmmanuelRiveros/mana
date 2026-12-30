/** Comprueba el contenido de cada idioma. Se ejecuta en cada build: npm run check:data */
import { readdir, readFile } from 'node:fs/promises';
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../src/i18n';
import {
  checkAchievements,
  checkArtworks,
  checkContent,
  checkGlossary,
  checkMap,
  checkRoutes,
  checkTranslation,
} from './content-rules';
import {
  checkHighlights,
  checkPassageParity,
  checkPassages,
  collectReferences,
  correctBible,
  CORRECTIONS,
} from './passages';

/** La carpeta de cada idioma y la Biblia de donde salen sus citas. */
const EDITIONS: Record<Language, { folder: string; bible: string }> = {
  es: { folder: '../src/data', bible: 'vbl' },
  en: { folder: '../src/data/en', bible: 'bsb' },
  pt: { folder: '../src/data/pt', bible: 'blivre' },
};

async function readJson(path: string) {
  return JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
}

async function readContent(language: Language) {
  const [routes, units, dailyVerses, achievements, artworkTexts, glossary] = await Promise.all(
    ['routes', 'units', 'dailyVerses', 'achievements', 'artworkTexts', 'glossary'].map((name) =>
      readJson(`${EDITIONS[language].folder}/${name}.json`),
    ),
  );
  return { language, routes, units, dailyVerses, achievements, artworkTexts, glossary };
}

const artworks = await readJson('../src/data/artworks.json');
const artworkFiles = await readdir(new URL('../public/art', import.meta.url));
const map = await readJson('../src/data/map.json');
const mapWaters = await readJson('../src/data/mapWaters.json');
const spanish = await readContent('es');
const readPassages = (language: Language) => readJson(`../public/passages/${language}.json`);
const spanishPassages = await readPassages('es');
const errors = checkHighlights(await readJson('../src/data/passageHighlights.json'), spanishPassages);
for (const language of LANGUAGES) {
  const content = await readContent(language);
  const { routes, units, dailyVerses, achievements, artworkTexts, glossary } = content;
  const bible = await readJson(`../sources/${EDITIONS[language].bible}.json`);
  const passages = await readPassages(language);
  const corrected = correctBible(bible, CORRECTIONS[language]);
  errors.push(
    ...[
      ...checkContent(units, dailyVerses, bible, language),
      ...checkRoutes(routes, units, language),
      ...checkAchievements(achievements, units, dailyVerses),
      ...checkArtworks(artworks, artworkTexts, units, dailyVerses, artworkFiles),
      ...checkGlossary(glossary, units, bible, language),
      ...checkMap(glossary, map, mapWaters),
      ...checkTranslation(spanish, content),
      ...checkPassages(passages, collectReferences(units, dailyVerses), corrected, language),
      ...checkPassageParity(spanishPassages, passages),
    ].map((error) => `${LANGUAGE_NAMES[language]}. ${error}`),
  );
}
if (errors.length > 0) {
  console.error(`Hay ${errors.length} errores en los datos:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
const checked = LANGUAGES.map(
  (language) => `${LANGUAGE_NAMES[language]} (${EDITIONS[language].bible.toUpperCase()})`,
);
console.log(
  `Datos correctos: esquema, respuestas, rutas, logros, cuadros, glosario, mapa, citas, pasajes y paridad en ${checked.join(', ')}.`,
);
