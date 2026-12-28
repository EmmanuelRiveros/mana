/**
 * Copia de sources/ a public/passages/{idioma}.json los pasajes que citan las lecciones, y solo esos. Aplica las `CORRECTIONS` de
 * scripts/passages.ts, que son solo de formato, sin tocar sources/.
 * Hay que repetirlo al cambiar una cita o `src/data/passageHighlights.json`: npm run extract:passages
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../src/i18n';
import { collectReferences, correctBible, CORRECTIONS, extractPassages } from './passages';

const SOURCES: Record<Language, { folder: string; bible: string }> = {
  es: { folder: '../src/data', bible: 'vbl' },
  en: { folder: '../src/data/en', bible: 'bsb' },
  pt: { folder: '../src/data/pt', bible: 'blivre' },
};

const readJson = async (path: string) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const kilobytes = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

const highlights = await readJson('../src/data/passageHighlights.json');
await mkdir(new URL('../public/passages/', import.meta.url), { recursive: true });
for (const language of LANGUAGES) {
  const { folder, bible } = SOURCES[language];
  const [units, dailyVerses, verses] = await Promise.all(
    [`${folder}/units.json`, `${folder}/dailyVerses.json`, `../sources/${bible}.json`].map(readJson),
  );
  const references = collectReferences(units, dailyVerses);
  const { passages, missing } = extractPassages(
    references,
    correctBible(verses, CORRECTIONS[language]),
    highlights,
    language,
  );
  // Un pasaje por línea: pesa casi lo mismo que en una sola y los cambios se revisan mejor.
  const json = `[\n${passages.map((passage) => JSON.stringify(passage)).join(',\n')}\n]\n`;
  await writeFile(new URL(`../public/passages/${language}.json`, import.meta.url), json);

  const size = `${kilobytes(Buffer.byteLength(json))}, ${kilobytes(gzipSync(json).length)} comprimido`;
  console.log(`${LANGUAGE_NAMES[language]}: ${passages.length} de ${references.length} pasajes (${size}).`);
  for (const reference of missing) console.log(`  No se encontró ${reference}.`);
}
