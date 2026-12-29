import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MATCH_PAIRS, withMatchPairs } from '../e2e/fixtures/matchPairs';
import { checkContent, checkTranslation } from '../scripts/content-rules';
import type { Language } from '../src/i18n';
import {
  INITIAL_MATCH,
  isSelfChecking,
  mixPairIds,
  tapTile,
  type MatchState,
  type Side,
  type TapResult,
} from '../src/lib/matchPairs';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

/** Toca varias fichas seguidas, escritas como "left:luz", y devuelve qué pasó con cada una. */
function tapAll(taps: string[], start: MatchState = INITIAL_MATCH) {
  let state = start;
  const results: TapResult[] = [];
  for (const tap of taps) {
    const [side, id] = tap.split(':') as [Side, string];
    const next = tapTile(state, { side, id });
    state = next.state;
    results.push(next.result);
  }
  return { state, results };
}

test('dos fichas con el mismo id forman pareja, se empiece por la columna que se empiece', () => {
  const { state, results } = tapAll(['left:luz', 'right:luz', 'right:mar', 'left:mar']);
  assert.deepEqual(results, ['selected', 'match', 'selected', 'match']);
  assert.deepEqual(state, { matchedIds: ['luz', 'mar'] });
});

test('al fallar se sueltan las dos fichas y se conservan las parejas hechas', () => {
  const { state, results } = tapAll(['left:luz', 'right:luz', 'left:mar', 'right:cielo']);
  assert.equal(results.at(-1), 'mismatch');
  assert.deepEqual(state.matchedIds, ['luz']);
  assert.equal(state.selected, undefined);
  assert.deepEqual(state.mismatch, [
    { side: 'left', id: 'mar' },
    { side: 'right', id: 'cielo' },
  ]);
  // No hay que esperar a que se vaya el aviso para tocar otra ficha.
  assert.deepEqual(tapAll(['left:cielo', 'right:cielo'], state).results, ['selected', 'match']);
});

test('tocar otra ficha de la misma columna cambia la elección, sin contar como intento', () => {
  const { state, results } = tapAll(['left:luz', 'left:mar']);
  assert.deepEqual(results, ['selected', 'selected']);
  assert.deepEqual(state.selected, { side: 'left', id: 'mar' });
});

test('un doble toque nunca cuenta como otro intento', () => {
  const twice = (...taps: string[]) => tapAll(taps.flatMap((tap) => [tap, tap])).results;
  assert.deepEqual(twice('left:luz', 'right:luz'), ['selected', 'ignored', 'match', 'ignored']);
  assert.deepEqual(twice('left:luz', 'right:mar'), ['selected', 'ignored', 'mismatch', 'ignored']);
  // Tampoco tocar una ya emparejada. La primera ficha del fallo sí se puede elegir otra vez enseguida.
  assert.equal(tapAll(['left:luz', 'right:mar', 'left:luz']).results.at(-1), 'selected');
  assert.equal(tapAll(['left:luz', 'right:luz', 'left:mar', 'right:luz']).results.at(-1), 'ignored');
});

test('la segunda columna tiene las mismas fichas y nunca sale ya ordenada', () => {
  const ids = ['a', 'b', 'c', 'd'];
  for (const random of [() => 0, () => 0.5, () => 0.999, ...Array<() => number>(200).fill(Math.random)]) {
    const mixed = mixPairIds(ids, random);
    assert.deepEqual([...mixed].sort(), ids);
    assert.notDeepEqual(mixed, ids);
  }
  assert.deepEqual(ids, ['a', 'b', 'c', 'd']);
});

const EDITIONS = [
  ['es', '../src/data', 'vbl'],
  ['en', '../src/data/en', 'bsb'],
  ['pt', '../src/data/pt', 'blivre'],
] as const;

/** El contenido de un idioma con el ejercicio de prueba, y `change` para estropearlo. */
function readWith(language: Language, change: (exercise: any) => void = () => {}) {
  const [, folder] = EDITIONS.find(([other]) => other === language)!;
  const content = {
    language,
    routes: read(`${folder}/routes.json`),
    units: withMatchPairs(read(`${folder}/units.json`), language),
    dailyVerses: read(`${folder}/dailyVerses.json`),
    achievements: read(`${folder}/achievements.json`),
    artworkTexts: read(`${folder}/artworkTexts.json`),
    glossary: read(`${folder}/glossary.json`),
  };
  change(content.units[0].lessons[0].exercises[0]);
  return content;
}

test('un ejercicio de parejas bien hecho pasa la revisión en los 3 idiomas', () => {
  const spanish = readWith('es');
  // Ocupa el lugar del único `fill_blank` de su lección, pero la unidad tiene más.
  for (const [language, , bible] of EDITIONS) {
    const content = readWith(language);
    const errors = checkContent(
      content.units,
      content.dailyVerses,
      read(`../sources/${bible}.json`),
      language,
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(checkTranslation(spanish, content), []);
    assert.ok(isSelfChecking(MATCH_PAIRS[language]));
  }
});

test('detecta parejas incompletas, repetidas o ambiguas', () => {
  const bible = read('../sources/vbl.json');
  const cases: [(exercise: any) => void, RegExp][] = [
    [(e) => e.pairs.splice(2), /debe tener 3 o 4 parejas/],
    [(e) => e.pairs.push({ id: 'mar', left: 'Otro día', right: 'El mar' }), /debe tener 3 o 4 parejas/],
    [(e) => (e.pairs = 'x'), /«pairs» debe ser una lista/],
    [(e) => delete e.pairs, /faltan campos: pairs/],
    [(e) => (e.options = []), /sobran campos: options/],
    [(e) => (e.pairs[1].id = 'luz'), /parejas con el mismo id/],
    [(e) => (e.pairs[1].id = ' '), /falta el texto de «id»/],
    [(e) => (e.pairs[1].left = ' '), /falta el texto de «left»/],
    [(e) => delete e.pairs[1].right, /falta el texto de «right»/],
    [(e) => (e.pairs[1].hint = 'x'), /sobran campos en una pareja: hint/],
    [(e) => (e.pairs[1].right = 'la  LUZ.'), /dos fichas dicen lo mismo/],
    [(e) => (e.pairs[1].left = 'Primer dia'), /dos fichas dicen lo mismo/],
    [(e) => (e.pairs[1].left = 'La luz'), /dos fichas dicen lo mismo/],
    [(e) => (e.pairs[1].right = 'x'.repeat(41)), /pasa de 40 letras/],
    [(e) => (e.pairs[1].right = '“Haya plantas”'), /“Haya plantas” no está en Génesis 1:3-27/],
  ];
  for (const [change, expected] of cases) {
    const { units, dailyVerses } = readWith('es', change);
    assert.match(checkContent(units, dailyVerses, bible, 'es').join('\n'), expected);
  }
});

test('las parejas van a la par entre idiomas', () => {
  const spanish = readWith('es');
  for (const language of ['en', 'pt'] as const) {
    for (const change of [
      (e: any) => e.pairs.pop(),
      (e: any) => (e.pairs[0].id = 'light'),
      (e: any) => e.pairs.reverse(),
    ])
      assert.match(
        checkTranslation(spanish, readWith(language, change)).join('\n'),
        /prueba-parejas: no coincide/,
      );
  }
});
