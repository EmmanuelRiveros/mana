/** Comprueba el contenido de cada idioma. Se ejecuta en cada build: npm run check:data */
import { readFile } from 'node:fs/promises';
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../src/i18n';
import { checkAchievements, checkContent, checkRoutes, checkTranslation } from './content-rules';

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
  const [routes, units, dailyVerses, achievements] = await Promise.all(
    ['routes', 'units', 'dailyVerses', 'achievements'].map((name) =>
      readJson(`${EDITIONS[language].folder}/${name}.json`),
    ),
  );
  return { language, routes, units, dailyVerses, achievements };
}

const spanish = await readContent('es');
const errors: string[] = [];
for (const language of LANGUAGES) {
  const content = await readContent(language);
  const { routes, units, dailyVerses, achievements } = content;
  const bible = await readJson(`../sources/${EDITIONS[language].bible}.json`);
  errors.push(
    ...[
      ...checkContent(units, dailyVerses, bible, language),
      ...checkRoutes(routes, units),
      ...checkAchievements(achievements, units, dailyVerses),
      ...checkTranslation(spanish, content),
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
console.log(`Datos correctos: esquema, respuestas, rutas, logros, citas y paridad en ${checked.join(', ')}.`);
