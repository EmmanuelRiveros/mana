/** Comprueba el contenido de cada idioma. Se ejecuta en cada build: npm run check:data */
import { readFile } from 'node:fs/promises';
import { checkAchievements, checkContent, checkRoutes, checkTranslation } from './content-rules';

async function readJson(path: string) {
  return JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
}

async function readContent(folder: string) {
  const [routes, units, dailyVerses, achievements] = await Promise.all(
    ['routes', 'units', 'dailyVerses', 'achievements'].map((name) => readJson(`${folder}/${name}.json`)),
  );
  return { routes, units, dailyVerses, achievements };
}

const [es, en, vbl, bsb] = await Promise.all([
  readContent('../src/data'),
  readContent('../src/data/en'),
  readJson('../sources/vbl.json'),
  readJson('../sources/bsb.json'),
]);

const errors = [
  ...[
    ...checkContent(es.units, es.dailyVerses, vbl),
    ...checkRoutes(es.routes, es.units),
    ...checkAchievements(es.achievements, es.units, es.dailyVerses),
  ].map((error) => `Español. ${error}`),
  ...[
    ...checkContent(en.units, en.dailyVerses, bsb),
    ...checkRoutes(en.routes, en.units),
    ...checkAchievements(en.achievements, en.units, en.dailyVerses),
    ...checkTranslation(es, en),
  ].map((error) => `Inglés. ${error}`),
];
if (errors.length > 0) {
  console.error(`Hay ${errors.length} errores en los datos:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(
  'Datos correctos en español e inglés: esquema, respuestas, rutas, logros y citas de la VBL y la BSB.',
);
