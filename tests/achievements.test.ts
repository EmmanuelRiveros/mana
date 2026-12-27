import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkAchievements } from '../scripts/content-rules';
import { getAchievements } from '../src/lib/achievements';
import { migrateProgress, PROGRESS_VERSION } from '../src/lib/migrateProgress';
import { INITIAL_PROGRESS, type Progress } from '../src/lib/progress';
import type { Achievement } from '../src/types/achievement';
import type { DailyVerse, Unit } from '../src/types/lesson';

const read = (file: string) =>
  JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const units: Unit[] = read('units.json');
const dailyVerses: DailyVerse[] = read('dailyVerses.json');
const achievements: Achievement[] = read('achievements.json');

const unlockedWith = (progress: Partial<Progress>) =>
  getAchievements(achievements, { ...INITIAL_PROGRESS, ...progress }, units)
    .filter((status) => status.unlocked)
    .map((status) => status.achievement.id);

test('los logros se consiguen con el progreso y ninguno sale regalado', () => {
  assert.deepEqual(unlockedWith({}), []);
  const firstUnit = units.find((unit) => unit.id === 'u1')!.lessons.map((lesson) => lesson.id);
  assert.deepEqual(unlockedWith({ completedLessonIds: firstUnit.slice(0, 2) }), ['first-lesson']);
  assert.deepEqual(unlockedWith({ completedLessonIds: firstUnit }), ['first-lesson', 'exodus']);
  assert.deepEqual(unlockedWith({ streak: 1, bestStreak: 7 }), ['streak-3', 'streak-7']);
  const everything = {
    completedLessonIds: units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id)),
    completedVerseIds: dailyVerses.map((verse) => verse.id),
    bestStreak: 30,
  };
  assert.equal(unlockedWith(everything).length, achievements.length);
});

test('detecta un logro imposible o repetido', () => {
  assert.deepEqual(checkAchievements(achievements, units, dailyVerses), []);
  const impossible: Achievement = { ...achievements[0], rule: { type: 'lessons', goal: 999 } };
  const errors = checkAchievements([...achievements, impossible], units, dailyVerses).join('\n');
  assert.match(errors, /no se puede conseguir/);
  assert.match(errors, /ids repetidos/);
});

test('el progreso guardado antes del perfil se conserva entero', () => {
  const { bestStreak, completedVerseIds, ...initial } = INITIAL_PROGRESS;
  const old = {
    ...initial,
    xp: 75,
    streak: 4,
    completedLessonIds: ['u1-l1'],
    lastDailyVerseDate: '2026-12-22',
  };
  const migrated = migrateProgress({ ...old, hearts: 5 }, 1);
  assert.deepEqual({ ...migrated, ...old }, migrated);
  assert.equal(migrated.bestStreak, 4);
  // El 22 de diciembre tocaba este con los 3 versículos de entonces.
  assert.deepEqual(migrated.completedVerseIds, ['dv-isaias-41-10']);
  assert.equal(migrateProgress(migrated, PROGRESS_VERSION), migrated);
});
