import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { getDailyVerse } from '../src/lib/dailyVerse';
import { toDateKey } from '../src/lib/date';
import type { DailyVerse } from '../src/types/lesson';

const verse = (id: string, dateKey = 'default') => ({ id, dateKey }) as DailyVerse;
const verses = [verse('a'), verse('navidad', '2026-12-25'), verse('b'), verse('c')];
const idOn = (dateKey: string) => getDailyVerse(verses, dateKey)?.id;

test('una fecha exacta tiene prioridad', () => assert.equal(idOn('2026-12-25'), 'navidad'));

test('los "default" se turnan, también al cambiar de mes y de año', () => {
  const days = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'].map(idOn);
  assert.equal(new Set(days.slice(0, 3)).size, 3);
  assert.equal(days[3], days[0]);
});

test('la misma fecha da siempre el mismo versículo', () =>
  assert.equal(idOn('2026-12-22'), idOn('2026-12-22')));

test('sin versículos disponibles no falla', () => {
  assert.equal(getDailyVerse([], '2026-12-22'), undefined);
});

test('la fecha es la local, no la de UTC', () => {
  assert.equal(toDateKey(new Date(2026, 11, 22, 23, 59)), '2026-12-22');
  assert.equal(toDateKey(new Date(2026, 11, 22, 0, 1)), '2026-12-22');
});

test('el banco real da 30 días seguidos sin repetir y después vuelve a empezar', () => {
  const bank: DailyVerse[] = JSON.parse(
    readFileSync(new URL('../src/data/dailyVerses.json', import.meta.url), 'utf8'),
  );
  // Más de un año, con cambios de mes, de año y de hora y un 29 de febrero.
  const ids = Array.from({ length: 800 }, (_, day) => {
    const date = new Date(2026, 11, 1 + day, 0, 0, 1);
    return getDailyVerse(bank, toDateKey(date))!.id;
  });
  for (let start = 0; start + 30 < ids.length; start++) {
    assert.equal(new Set(ids.slice(start, start + 30)).size, 30);
    assert.equal(ids[start + 30], ids[start]);
  }
});
