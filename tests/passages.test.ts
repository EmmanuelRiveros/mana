import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  checkHighlights,
  checkPassageParity,
  checkPassages,
  collectReferences,
  correctBible,
  CORRECTIONS,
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
    const bible = correctBible(EDITIONS[language].bible, CORRECTIONS[language]);
    const references = referencesOf(language);
    const { passages, missing } = extractPassages(references, bible, HIGHLIGHTS, language);
    assert.deepEqual(missing, []);
    assert.deepEqual(passagesOf(language), passages);
    assert.equal(passages.length, references.length);
    assert.deepEqual(checkPassages(passages, references, bible, language), []);
    assert.deepEqual(checkPassageParity(spanish, passages), []);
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
    return checkPassages(passages, references, correctBible(EDITIONS.es.bible, CORRECTIONS.es), 'es').join(
      '\n',
    );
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
  assert.match(checkPassageParity(spanish, english.slice(1)).join(), /GEN 1:1: falta/);
  assert.match(checkPassageParity(spanish.slice(1), english).join(), /GEN 1:1: en español no está/);
  assert.match(checkHighlights({}, spanish).join(), /LUK 23:33-53: sus destacados no están al día/);
  assert.match(checkHighlights({ ...HIGHLIGHTS, 'LUK 1:1': [1] }, spanish).join(), /ninguna lección cita/);
});

test('las correcciones de la VBL solo añaden espacios, y la portuguesa solo quita la nota al pie', () => {
  const withoutSpaces = (text: string) => text.replaceAll(' ', '');
  for (const { verse, wrong, right } of CORRECTIONS.es) {
    assert.notEqual(wrong, right, verse);
    assert.equal(withoutSpaces(right), withoutSpaces(wrong), verse);
  }
  assert.deepEqual(CORRECTIONS.en, []);
  const matthew = passagesOf('pt').find(({ id }) => id === 'MAT 5:43-44')!;
  const { text } = matthew.verses[1];
  assert.ok(text.endsWith('e orai pelos que vos maltratam e vos perseguem,'));
  assert.ok(EDITIONS.pt.bible['MAT 5:44'].startsWith(text));
});

test('una corrección que ya no encaja con la fuente detiene la extracción', () => {
  const correction = { verse: 'LUK 1:1', wrong: 'ab', right: 'a b' };
  const bible = { 'LUK 1:1': 'ab c' };
  assert.deepEqual(correctBible(bible, [correction]), { 'LUK 1:1': 'a b c' });
  assert.deepEqual(bible, { 'LUK 1:1': 'ab c' });
  for (const text of ['a b c', 'ab ab']) {
    assert.throws(() => correctBible({ 'LUK 1:1': text }, [correction]), /LUK 1:1 no dice «ab»/);
  }
  assert.throws(() => correctBible({}, [correction]), /LUK 1:1/);
});
