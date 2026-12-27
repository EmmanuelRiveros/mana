import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTENT } from '../src/data';
import { findNearMiss, isSameTry, judge, type NearMiss } from '../src/lib/nearMiss';

/** Comprueba un orden como lo hace la lección. */
const check = (order: string[], correct: string[], warned?: NearMiss) => {
  const nearMiss = findNearMiss(order, correct);
  const isCorrect = order.every((id, index) => id === correct[index]);
  return { nearMiss, verdict: judge(isCorrect, nearMiss, warned) };
};

const permutations = (ids: string[]): string[][] =>
  ids.length < 2
    ? [ids]
    : ids.flatMap((id) => permutations(ids.filter((other) => other !== id)).map((rest) => [id, ...rest]));

for (const { correct, swapped, otherSwap, correctCount } of [
  { correct: ['a', 'b', 'c'], swapped: ['b', 'a', 'c'], otherSwap: ['a', 'c', 'b'], correctCount: 1 },
  {
    correct: ['a', 'b', 'c', 'd'],
    swapped: ['a', 'd', 'c', 'b'],
    otherSwap: ['b', 'a', 'c', 'd'],
    correctCount: 2,
  },
]) {
  const total = correct.length;

  test(`${total} sucesos: un solo intercambio avisa y dice cuántos están bien`, () => {
    const { nearMiss, verdict } = check(swapped, correct);
    assert.equal(verdict, 'almost');
    assert.deepEqual(nearMiss, { order: swapped, correctCount, total });
  });

  test(`${total} sucesos: tras el aviso, corregir es un acierto`, () => {
    const warned = check(swapped, correct).nearMiss;
    assert.equal(check(correct, correct, warned).verdict, 'correct');
  });

  test(`${total} sucesos: tras el aviso, otro orden equivocado es un fallo`, () => {
    const warned = check(swapped, correct).nearMiss;
    assert.equal(check(otherSwap, correct, warned).verdict, 'wrong');
    assert.equal(check([...correct.slice(1), correct[0]], correct, warned).verdict, 'wrong');
  });

  test(`${total} sucesos: solo se bloquea el mismo orden que recibió el aviso`, () => {
    const warned = check(swapped, correct).nearMiss;
    assert.equal(isSameTry(findNearMiss([...swapped], correct), warned), true);
    assert.equal(isSameTry(findNearMiss(otherSwap, correct), warned), false);
    assert.equal(isSameTry(findNearMiss(correct, correct), warned), false);
    assert.equal(isSameTry(findNearMiss(swapped, correct), undefined), false);
  });

  test(`${total} sucesos: con 3 o más puestos mal no hay aviso`, () => {
    const verdicts = permutations(correct).map((order) => check(order, correct).verdict);
    const count = (verdict: string) => verdicts.filter((other) => other === verdict).length;
    assert.equal(count('correct'), 1);
    // Tantos avisos como pares se pueden formar.
    assert.equal(count('almost'), (total * (total - 1)) / 2);
    assert.equal(check([...correct.slice(1), correct[0]], correct).verdict, 'wrong');
  });
}

test('un orden incompleto no es un casi', () => {
  assert.equal(findNearMiss(['b', 'a'], ['a', 'b', 'c', 'd']), undefined);
});

for (const [language, { units, dailyVerses }] of Object.entries(CONTENT)) {
  test(`${language}: intercambiar dos sucesos avisa en todos los ejercicios de ordenar`, () => {
    const exercises = [...units.flatMap((unit) => unit.lessons), ...dailyVerses]
      .flatMap((item) => item.exercises)
      .filter((exercise) => exercise.type === 'timeline_order');
    assert.ok(exercises.length > 0);
    for (const { id, correctOrderIds } of exercises) {
      const [first, second, ...rest] = correctOrderIds;
      assert.equal(check([second, first, ...rest], correctOrderIds).verdict, 'almost', id);
    }
  });
}
