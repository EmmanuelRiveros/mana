import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTENT } from '../src/data';
import { matchLanguage } from '../src/i18n';
import { pickHeartPractice } from '../src/lib/heartPractice';

for (const [language, { units, dailyVerses }] of Object.entries(CONTENT)) {
  const lessons = units.flatMap((unit) => unit.lessons);
  /** Los ids de todos los ejercicios que salen en 300 prácticas. */
  const pickedWith = (completedLessonIds: string[], completedVerseIds: string[]) => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const ids = pickHeartPractice(units, dailyVerses, { completedLessonIds, completedVerseIds }).map(
        (e) => e.id,
      );
      assert.equal(new Set(ids).size, 3);
      ids.forEach((id) => seen.add(id));
    }
    return [...seen].sort();
  };
  const idsOf = (...items: { exercises: { id: string }[] }[]) =>
    items.flatMap((item) => item.exercises.map((exercise) => exercise.id)).sort();

  test(`${language}: la práctica sale de lo completado y varía`, () => {
    assert.deepEqual(
      pickedWith([lessons[1].id, lessons[4].id], [dailyVerses[7].id]),
      idsOf(lessons[1], lessons[4], dailyVerses[7]),
    );
  });

  test(`${language}: sin nada completado sale de la primera lección`, () => {
    assert.deepEqual(pickedWith([], []), idsOf(lessons[0]));
  });

  test(`${language}: con un solo versículo completado, la primera lección pone lo que falta`, () => {
    assert.deepEqual(pickedWith([], [dailyVerses[0].id]), idsOf(dailyVerses[0], lessons[0]));
  });
}

test('el idioma inicial es el primero del dispositivo que tenga la app', () => {
  assert.equal(matchLanguage(['es-MX', 'en']), 'es');
  assert.equal(matchLanguage(['en-US', 'es']), 'en');
  assert.equal(matchLanguage(['fr-FR', 'EN-gb', 'es']), 'en');
  assert.equal(matchLanguage(['fr-FR']), 'es');
  assert.equal(matchLanguage([]), 'es');
});
