import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toSpokenText } from '../scripts/pronunciation';
import { CONTENT } from '../src/data';
import { LANGUAGES } from '../src/i18n';
import { narrateDailyVerse, narrateLesson } from '../src/lib/narration';

const keysIn = (language: (typeof LANGUAGES)[number]) => {
  const { units, dailyVerses } = CONTENT[language];
  return [
    ...units.flatMap((unit) => unit.lessons.flatMap(narrateLesson)),
    ...dailyVerses.flatMap(narrateDailyVerse),
  ].map(({ key }) => key);
};

test('cada texto tiene su propia clave, igual en todos los idiomas', () => {
  const keys = keysIn('es');
  assert.equal(new Set(keys).size, keys.length);
  for (const language of LANGUAGES) assert.deepEqual(keysIn(language), keys);
});

test('la pronunciación solo cambia palabras enteras y quita las comillas', () => {
  assert.equal(toSpokenText('El monte Horeb, “Horeb”.', 'es'), 'El monte Oreb, Oreb.');
  assert.equal(toSpokenText('Horebita y Rahab', 'es'), 'Horebita y Raáb');
  assert.equal(toSpokenText('Rahab', 'en'), 'Rahab');
  assert.equal(toSpokenText('Mito ou verdade?', 'pt'), 'Mito, ou verdade?');
});
