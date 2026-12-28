import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  checkHighlights,
  checkPassageParity,
  checkPassages,
  collectReferences,
  EXCLUDED,
  extractPassages,
} from '../scripts/passages';
import { LANGUAGES } from '../src/i18n';
import { findPassage } from '../src/lib/passages';
import { getPassageId, parseReference } from '../src/lib/reference';
import type { Passage } from '../src/types/passage';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const EDITIONS = {
  es: { folder: '../src/data', bible: read('../sources/vbl.json') },
  en: { folder: '../src/data/en', bible: read('../sources/bsb.json') },
  pt: { folder: '../src/data/pt', bible: read('../sources/blivre.json') },
};
const HIGHLIGHTS = read('../src/data/passageHighlights.json');
const passagesOf = (language: string): Passage[] => read(`../public/passages/${language}.json`);
const referencesOf = (language: keyof typeof EDITIONS) => {
  const { folder } = EDITIONS[language];
  return collectReferences(read(`${folder}/units.json`), read(`${folder}/dailyVerses.json`));
};

test('entiende citas de un versículo y por rango', () => {
  assert.deepEqual(parseReference('Éxodo 14:14', 'es'), { book: 'EXO', chapter: 14, first: 14, last: 14 });
  assert.deepEqual(parseReference('Lucas 23:33-53', 'es'), { book: 'LUK', chapter: 23, first: 33, last: 53 });
  assert.deepEqual(parseReference('1 Corintios 13:4', 'es'), { book: '1CO', chapter: 13, first: 4, last: 4 });
});

test('la misma cita tiene la misma clave en todos los idiomas, aunque se escriba algo distinto', () => {
  assert.equal(getPassageId('Lucas 23:33-53', 'es'), 'LUK 23:33-53');
  assert.equal(getPassageId('Luke 23:33-53', 'en'), 'LUK 23:33-53');
  assert.equal(getPassageId('Gênesis 1:1', 'pt'), 'GEN 1:1');
  assert.equal(getPassageId('  Lucas  23:33 – 53 ', 'es'), 'LUK 23:33-53');
  assert.equal(getPassageId('Éxodo 3:5'.normalize('NFD'), 'es'), 'EXO 3:5');
  assert.equal(getPassageId('Éxodo 3:5-5', 'es'), 'EXO 3:5');
});

test('no entiende citas incompletas, al revés o con el libro en otro idioma', () => {
  for (const reference of [
    '',
    'Lucas',
    'Lucas 23',
    'Lucas 23:53-33',
    'Luke 23:33',
    'Lucas 23:33-',
    'Tobías 1:1',
  ])
    assert.equal(getPassageId(reference, 'es'), undefined, reference);
});

test('una cita sin pasaje no da error: simplemente no se encuentra', () => {
  const passages = passagesOf('es');
  assert.equal(findPassage(passages, 'Lucas 23:33-53', 'es')?.verses.length, 21);
  assert.equal(findPassage(passages, 'Lucas 1:1', 'es'), undefined);
  assert.equal(findPassage(passages, 'no es una cita', 'es'), undefined);
  assert.equal(findPassage([], 'Lucas 23:33-53', 'es'), undefined);
});

test('los archivos publicados son los que salen de las Biblias, sin errores y a la par', () => {
  const spanish = passagesOf('es');
  assert.deepEqual(checkHighlights(HIGHLIGHTS, spanish), []);
  for (const language of LANGUAGES) {
    const { bible } = EDITIONS[language];
    const references = referencesOf(language);
    const { passages, missing } = extractPassages(references, bible, HIGHLIGHTS, language);
    assert.deepEqual(missing, []);
    assert.deepEqual(passagesOf(language), passages);
    assert.equal(passages.length, references.length - Object.keys(EXCLUDED[language]).length);
    assert.deepEqual(checkPassages(passages, references, bible, language), []);
    assert.deepEqual(checkPassageParity(spanish, passages, language), []);
  }
});

test('una cita que no está en la Biblia se deja fuera y se avisa, sin rellenarla', () => {
  const bible = { 'LUK 1:1': 'Uno', 'LUK 1:3': 'Tres' };
  const result = extractPassages(['Lucas 1:1', 'Lucas 1:1-3', 'Lucas 9:9'], bible, {}, 'es');
  assert.deepEqual(result.passages, [
    { id: 'LUK 1:1', refLabel: 'Lucas 1:1', translation: 'VBL', verses: [{ verse: 1, text: 'Uno' }] },
  ]);
  assert.deepEqual(result.missing, ['Lucas 1:1-3', 'Lucas 9:9']);
});

test('detecta un pasaje vacío, cambiado, incompleto, que falta o con destacados que no son suyos', () => {
  const references = referencesOf('es');
  const errorsAfter = (change: (passages: Passage[], luke: Passage) => void) => {
    const passages = passagesOf('es');
    change(
      passages,
      passages.find(({ id }) => id === 'LUK 23:33-53')!,
    );
    return checkPassages(passages, references, EDITIONS.es.bible, 'es').join('\n');
  };
  assert.match(
    errorsAfter((_, luke) => (luke.verses[0].text = ' ')),
    /el versículo 33 está vacío/,
  );
  assert.match(
    errorsAfter((_, luke) => (luke.verses[1].text += '.')),
    /34 no coincide con su Biblia/,
  );
  assert.match(
    errorsAfter((_, luke) => luke.verses.pop()),
    /exactamente los versículos/,
  );
  assert.match(
    errorsAfter((_, luke) => (luke.translation = 'BSB')),
    /translation debe ser «VBL»/,
  );
  assert.match(
    errorsAfter((_, luke) => (luke.highlightVerses = [54])),
    /highlightVerses/,
  );
  assert.match(
    errorsAfter((_, luke) => Object.assign(luke, { nota: 1 })),
    /sobran campos: nota/,
  );
  assert.match(
    errorsAfter((passages) => passages.shift()),
    /falta el pasaje «Génesis 1:1»/,
  );
});

test('detecta que un idioma no va a la par o que un destacado no se aplicó', () => {
  const spanish = passagesOf('es');
  const english = passagesOf('en');
  assert.match(checkPassageParity(spanish, english.slice(1), 'en').join(), /GEN 1:1: falta/);
  assert.match(checkPassageParity(spanish.slice(1), english, 'en').join(), /GEN 1:1: en español no está/);
  assert.match(checkHighlights({}, spanish).join(), /LUK 23:33-53: sus destacados no están al día/);
  assert.match(checkHighlights({ ...HIGHLIGHTS, 'LUK 1:1': [1] }, spanish).join(), /ninguna lección cita/);
});
