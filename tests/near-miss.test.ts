import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTENT } from '../src/data';
import { findNearMiss, isSameTry, judge, longestIncreasing, type NearMiss } from '../src/lib/nearMiss';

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

for (const { correct, swapped, flaggedIds, otherSwap, correctCount } of [
  {
    correct: ['a', 'b', 'c'],
    swapped: ['b', 'a', 'c'],
    flaggedIds: ['b', 'a'],
    otherSwap: ['a', 'c', 'b'],
    correctCount: 1,
  },
  {
    correct: ['a', 'b', 'c', 'd'],
    swapped: ['a', 'd', 'c', 'b'],
    flaggedIds: ['d', 'b'],
    otherSwap: ['b', 'a', 'c', 'd'],
    correctCount: 2,
  },
]) {
  const total = correct.length;

  test(`${total} sucesos: un solo intercambio avisa y dice cuántos están bien`, () => {
    const { nearMiss, verdict } = check(swapped, correct);
    assert.equal(verdict, 'almost');
    assert.deepEqual(nearMiss, { kind: 'swap', order: swapped, flaggedIds, correctCount, total });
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
}

const FOUR = ['a', 'b', 'c', 'd'];

test('tras el aviso, de los 24 órdenes solo se bloquea el avisado, también al volver a él', () => {
  for (const order of permutations(FOUR)) {
    const warned = findNearMiss(order, FOUR);
    if (!warned) continue;
    const blocked = permutations(FOUR).filter((other) => isSameTry(findNearMiss(other, FOUR), warned));
    assert.deepEqual(blocked, [order]);
  }
});

/** Los órdenes de `correct` que reciben cada tipo de aviso, o ninguno. */
const kinds = (correct: string[]) => {
  const all = permutations(correct).map((order) => findNearMiss(order, correct)?.kind);
  const count = (kind?: string) => all.filter((other) => other === kind).length;
  return { swap: count('swap'), moveOne: count('move_one'), none: count() };
};

test('la subsecuencia creciente más larga', () => {
  assert.equal(longestIncreasing([]), 0);
  assert.equal(longestIncreasing([0, 1, 2, 3]), 4);
  assert.equal(longestIncreasing([3, 0, 1, 2]), 3);
  assert.equal(longestIncreasing([1, 0, 3, 2]), 2);
  assert.equal(longestIncreasing([3, 2, 1, 0]), 1);
  assert.equal(longestIncreasing([1, 1]), 1);
});

test('4 sucesos: una sola tarjeta recorrida avisa aunque haya 3 o 4 puestos mal', () => {
  for (const [order, flagged, correctCount] of [
    [['d', 'a', 'b', 'c'], 'd', 0],
    [['b', 'c', 'd', 'a'], 'a', 0],
    [['c', 'a', 'b', 'd'], 'c', 1],
    [['a', 'c', 'd', 'b'], 'b', 1],
  ] as const) {
    const { nearMiss, verdict } = check([...order], FOUR);
    assert.equal(verdict, 'almost');
    assert.deepEqual(nearMiss, { kind: 'move_one', order, flaggedIds: [flagged], correctCount, total: 4 });
    assert.equal(isSameTry(nearMiss, nearMiss), true);
    assert.equal(check(FOUR, FOUR, nearMiss).verdict, 'correct');
    assert.equal(check(['b', 'a', 'c', 'd'], FOUR, nearMiss).verdict, 'wrong');
  }
});

test('se señalan justo los sucesos que hay que mover: dos en un intercambio y uno si solo está fuera de lugar', () => {
  for (const order of permutations(FOUR)) {
    const nearMiss = findNearMiss(order, FOUR);
    if (!nearMiss) continue;
    const { kind, flaggedIds } = nearMiss;
    assert.equal(flaggedIds.length, kind === 'swap' ? 2 : 1, order.join());
    // Los demás ya están en orden entre sí.
    const rest = order.filter((id) => !flaggedIds.includes(id));
    assert.deepEqual(rest, [...rest].sort(), order.join());
  }
});

test('dos vecinos cambiados cumplen las dos reglas, y gana el intercambio', () => {
  assert.equal(findNearMiss(['a', 'c', 'b', 'd'], FOUR)?.kind, 'swap');
});

test('con más de un error no hay aviso', () => {
  for (const order of [
    ['d', 'c', 'b', 'a'],
    ['b', 'a', 'd', 'c'],
    ['c', 'd', 'a', 'b'],
  ]) {
    assert.equal(check(order, FOUR).verdict, 'wrong');
  }
  // De los 24 órdenes de 4: el correcto y 11 con más errores no avisan.
  assert.deepEqual(kinds(FOUR), { swap: 6, moveOne: 6, none: 12 });
  // Con 3, los dos que tienen los 3 puestos mal son un fallo.
  assert.deepEqual(kinds(['a', 'b', 'c']), { swap: 3, moveOne: 0, none: 3 });
});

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
