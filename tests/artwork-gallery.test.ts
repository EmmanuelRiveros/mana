import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { joinArtworks } from '../src/lib/artwork';
import { countNewArtworks, getGallery, getLessonArtworkIds } from '../src/lib/artworkGallery';
import { INITIAL_LAST_LESSON } from '../src/lib/continueLesson';
import { completeLesson, INITIAL_PROGRESS } from '../src/lib/progress';
import { parseProgressFile, serializeProgress } from '../src/lib/progressFile';
import type { Route, Unit } from '../src/types/lesson';

const read = (file: string) =>
  JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const routes: Route[] = read('routes.json');
const units: Unit[] = read('units.json');
const artworks = joinArtworks(read('artworks.json'), read('artworkTexts.json'));
const NOW = new Date(2026, 11, 29, 12);

const lessonOf = (id: string, from = units) =>
  from.flatMap((unit) => unit.lessons).find((lesson) => lesson.id === id)!;
const unlockedIds = (completed: string[], from = units) =>
  getGallery(artworks, routes, from, completed)
    .filter(({ unlocked }) => unlocked)
    .map(({ artwork }) => artwork.id);

test('la galería tiene cada cuadro una vez, con su lección y su ruta', () => {
  const gallery = getGallery(artworks, routes, units, []);
  assert.deepEqual(gallery.map(({ artwork }) => artwork.id).sort(), artworks.map(({ id }) => id).sort());
  for (const { artwork, lesson, route, unlocked } of gallery) {
    assert.ok(getLessonArtworkIds(lesson).includes(artwork.id));
    assert.ok(route.unitIds.includes(lesson.unitId));
    assert.equal(unlocked, false);
  }
});

test('completar una lección descubre su cuadro, esté en la intro o en un ejercicio', () => {
  assert.deepEqual(unlockedIds(['u2-l1']), ['mana']);
  assert.deepEqual(unlockedIds(['g2-l3']), ['tunica']);
  assert.deepEqual(unlockedIds(['g1-l1', 'una-que-ya-no-existe']), []);
  const { completedLessonIds } = completeLesson(INITIAL_PROGRESS, 'g1-l3', 15, NOW);
  assert.deepEqual(unlockedIds(completedLessonIds), ['paloma']);
});

test('lo completado antes de que hubiera galería cuenta, también en una copia importada', () => {
  // Un progreso como los de siempre: no dice nada de cuadros.
  const state = {
    ...INITIAL_PROGRESS,
    ...INITIAL_LAST_LESSON,
    completedLessonIds: ['g1-l3', 'h2-l1'],
    name: '',
    avatarId: 'sun' as const,
  };
  const exported = serializeProgress(state, NOW);
  assert.doesNotMatch(exported, /artwork|gallery/i);
  const result = parseProgressFile(exported, NOW);
  assert.ok(result.ok);
  assert.deepEqual(unlockedIds(result.progress.completedLessonIds), ['paloma', 'saulo']);
});

test('un cuadro que está en dos lecciones se descubre con cualquiera y se avisa una sola vez', () => {
  const copy = structuredClone(units);
  lessonOf('g1-l1', copy).artworkId = 'paloma';
  assert.equal(getGallery(artworks, routes, copy, []).length, artworks.length);
  for (const id of ['g1-l1', 'g1-l3']) {
    assert.deepEqual(unlockedIds([id], copy), ['paloma']);
    const item = getGallery(artworks, routes, copy, [id]).find(({ artwork }) => artwork.id === 'paloma')!;
    assert.equal(item.lesson.id, id);
  }
  assert.equal(countNewArtworks(copy, lessonOf('g1-l3', copy), []), 1);
  assert.equal(countNewArtworks(copy, lessonOf('g1-l3', copy), ['g1-l1']), 0);
});

test('solo se avisa la primera vez, y solo si la lección tiene cuadro', () => {
  assert.equal(countNewArtworks(units, lessonOf('g1-l3'), []), 1);
  assert.equal(countNewArtworks(units, lessonOf('g1-l3'), ['g1-l3']), 0);
  assert.equal(countNewArtworks(units, lessonOf('g1-l1'), []), 0);
});
