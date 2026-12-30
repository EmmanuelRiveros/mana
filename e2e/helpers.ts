import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { LANGUAGE_NAMES, MESSAGES, type Language } from '../src/i18n';
import { isSelfChecking, type Side } from '../src/lib/matchPairs';
import { INITIAL_PROGRESS } from '../src/lib/progress';
import type { DailyVerse, Exercise, Lesson, Route, TimelineOrderExercise, Unit } from '../src/types/lesson';

const read = (file: string) =>
  JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));

/** Lo que hace falta para jugar la app en un idioma. */
function readEdition(language: Language, folder: string, bible: string) {
  const routes: Route[] = read(`${folder}routes.json`);
  const units: Unit[] = read(`${folder}units.json`);
  const dailyVerses: DailyVerse[] = read(`${folder}dailyVerses.json`);
  const lessonsOf = ({ unitIds }: Route) =>
    units.filter((unit) => unitIds.includes(unit.id)).flatMap((unit) => unit.lessons);
  const lessons = units.flatMap((unit) => unit.lessons);
  return {
    language,
    name: LANGUAGE_NAMES[language],
    t: MESSAGES[language],
    bible,
    routes,
    units,
    dailyVerses,
    lessons,
    lessonsOf,
  };
}
export const spanish = readEdition('es', '', 'VBL');
export const english = readEdition('en', 'en/', 'BSB');
export const portuguese = readEdition('pt', 'pt/', 'BLIVRE');
export const { dailyVerses, lessons } = spanish;
/** Las lecciones de Éxodo, que ya estaban antes de las rutas. */
export const exodusLessons = spanish.lessonsOf(spanish.routes[1]);

/** Como si la guía rápida ya se hubiera cerrado. Va después de lo que cada prueba guarde en los ajustes. */
export const skipGuide = (page: Page) =>
  page.addInitScript(() => {
    const saved = localStorage.getItem('mana-settings') ?? '{"version":2,"state":{}}';
    const settings = JSON.parse(saved);
    settings.state.guideSeen = true;
    localStorage.setItem('mana-settings', JSON.stringify(settings));
  });

/** Apaga la lectura automática, para probar las bocinas de una en una. */
export const turnOffAutoRead = (page: Page) =>
  page.addInitScript(() => {
    const saved = localStorage.getItem('mana-settings') ?? '{"version":2,"state":{}}';
    const settings = JSON.parse(saved);
    settings.state.autoRead ??= false;
    localStorage.setItem('mana-settings', JSON.stringify(settings));
  });

/**
 * Abre la app con el reloj simulado en `time`, o con el de verdad si es `null`. Hace falta el de
 * verdad para recargar y seguir jugando: tras recargar, el simulado no vuelve a cero, pero la línea
 * de tiempo de las animaciones sí, y cada salida se alarga tanto como llevara abierta la app.
 */
export async function openApp(page: Page, time: string | null = '2026-12-22T18:00:00Z') {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(String(error)));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text());
  });
  if (time) await page.clock.install({ time: new Date(time) });
  await skipGuide(page);
  await page.goto('/');
  return problems;
}

/** Abre la app con todas las lecciones completadas o, si se da `inProgress`, con esa a medias en un ejercicio. */
export async function openWith(
  page: Page,
  { language, lessons, routes }: Pick<typeof spanish, 'language' | 'lessons' | 'routes'>,
  { autoRead = false, inProgress }: { autoRead?: boolean; inProgress?: [string, number] } = {},
) {
  const [lessonId, exerciseIndex] = inProgress ?? [];
  const lesson = lessons.find(({ id }) => id === lessonId);
  const route = lesson && routes.find(({ unitIds }) => unitIds.includes(lesson.unitId))!;
  const state = {
    ...INITIAL_PROGRESS,
    completedLessonIds: lessons.map(({ id }) => id).filter((id) => id !== lessonId),
    ...(route && {
      lastRouteId: route.id,
      lastLessonId: lessonId,
      inProgressLesson: {
        routeId: route.id,
        lessonId,
        exerciseIndex,
        exerciseCount: lesson.exercises.length,
        failedIndexes: [],
      },
    }),
  };
  await page.addInitScript(
    ([progress, settings]) => {
      localStorage.setItem('mana-progress', progress);
      localStorage.setItem('mana-settings', settings);
    },
    [
      JSON.stringify({ version: 3, state }),
      JSON.stringify({ version: 2, state: { language, soundOn: false, autoRead } }),
    ],
  );
  return openApp(page);
}

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** El nodo del mapa. Está en una unidad; el botón fijo de abajo, que también lleva el título, no. */
export const lessonNode = (page: Page, lesson: Lesson) =>
  page.locator('main section').getByRole('button', { name: lesson.title });
/** El botón fijo de abajo: «Empezar», «Continuar» o «Siguiente lección». */
export const continueButton = (page: Page) => page.locator('[data-continue]');
/** El botón que dice qué libro está abierto y deja cambiarlo. */
export const routePicker = (page: Page, { t } = spanish) =>
  page.getByRole('button', { name: `${t.map.changeRoute}:` });
export async function chooseRoute(page: Page, route: Route, language = spanish) {
  await routePicker(page, language).click();
  await page.getByRole('dialog').getByRole('button', { name: route.title }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(routePicker(page, language)).toContainText(route.title);
}
/** Abre el libro donde está esa lección. */
export const chooseRouteOf = (page: Page, lesson: Lesson, language = spanish) =>
  chooseRoute(
    page,
    language.routes.find(({ unitIds }) => unitIds.includes(lesson.unitId))!,
    language,
  );
export const verseCard = (page: Page) => page.locator('[data-daily-verse]');
export const stat = (page: Page, text: string | RegExp) =>
  expect(page.locator('header').first().getByText(text)).toBeAttached();

/** Toca los sucesos en ese orden: los elige o, si ya lo estaban, los quita. */
export async function tapEvents(page: Page, { events }: TimelineOrderExercise, ids: string[]) {
  for (const id of ids) {
    const { label } = events.find((event) => event.id === id)!;
    await page.getByRole('dialog').getByRole('button', { name: label }).click();
  }
}

/** Una ficha de «Emparejar parejas», por su columna y su texto. */
export const pairTile = (page: Page, side: Side, text: string) =>
  page
    .getByRole('dialog')
    .getByRole('group')
    .nth(side === 'left' ? 0 : 1)
    .getByRole('button')
    .filter({
      has: page.getByText(text, { exact: true }),
    });

/**
 * Contesta un ejercicio de cualquier tipo, bien o mal, sin comprobarlo todavía. Las parejas se comprueban solas: aquí
 * se terminan siempre, y con `correct` en false se falla antes una vez.
 */
export async function answer(page: Page, exercise: Exercise, correct: boolean, { t } = spanish) {
  const dialog = page.getByRole('dialog');
  const choose = (name: string) => dialog.getByRole('button', { name, exact: true }).click();
  switch (exercise.type) {
    case 'multiple_choice': {
      const { options, correctIndex } = exercise;
      return choose(options[correct ? correctIndex : (correctIndex + 1) % options.length]);
    }
    case 'fill_blank': {
      const { options, correctAnswer } = exercise;
      return choose(correct ? correctAnswer : options.find((option) => option !== correctAnswer)!);
    }
    case 'true_false':
      return choose(exercise.isTrue === correct ? t.exercise.fact : t.exercise.myth);
    case 'word_order': {
      const missing = exercise.correctOrder.filter((_, index) => !exercise.prefilledIndexes?.includes(index));
      for (const word of correct ? missing : missing.reverse()) await choose(word);
      return;
    }
    case 'timeline_order': {
      const ids = correct ? exercise.correctOrderIds : [...exercise.correctOrderIds].reverse();
      return tapEvents(page, exercise, ids);
    }
    case 'match_pairs': {
      const { pairs } = exercise;
      if (!correct) {
        await pairTile(page, 'left', pairs[0].left).click();
        await pairTile(page, 'right', pairs[1].right).click();
        await expect(page.locator('[data-tile="wrong"]')).toHaveCount(0);
      }
      for (const { left, right } of pairs) {
        await pairTile(page, 'left', left).click();
        await pairTile(page, 'right', right).click();
      }
    }
  }
}

export async function expectNoOverflow(page: Page) {
  const hasOverflow = () =>
    page.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll('dialog, dialog div, main button, [data-continue]'),
      ].some((element) => element.scrollWidth > element.clientWidth + 1),
    );
  // Se reintenta porque, durante una animación, el contenido sí puede estar desplazado un instante.
  await expect.poll(hasOverflow, { message: 'hay contenido que se sale por los lados' }).toBe(false);
}

/** Nada se sale por los lados y el botón principal se ve entero. */
export async function expectGoodLayout(page: Page, mainButton: string) {
  await expectNoOverflow(page);
  await expect(button(page, mainButton)).toBeInViewport({ ratio: 0.99 });
}

/**
 * Juega desde la intro hasta el resumen. `results` dice qué ejercicios se aciertan a la primera.
 * Los fallados deben volver una sola vez al final, y `retryResult` dice si entonces se aciertan.
 */
export async function play(
  page: Page,
  exercises: Exercise[],
  results: boolean[],
  retryResult = true,
  edition = spanish,
) {
  const { t, bible } = edition;
  const firstTurns = exercises.map((exercise, index) => ({
    exercise,
    correct: results[index],
    isRetry: false,
  }));
  const retries = firstTurns
    .filter((turn) => !turn.correct)
    .map(({ exercise }) => ({ exercise, correct: retryResult, isRetry: true }));
  let done = 0;
  await expectGoodLayout(page, t.lesson.start);
  await button(page, t.lesson.start).click();
  for (const { exercise, correct, isRetry } of [...firstTurns, ...retries]) {
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: exercise.prompt })).toBeVisible();
    await expect(dialog.getByText(t.lesson.retry, { exact: true })).toHaveCount(isRetry ? 1 : 0);
    const selfChecking = isSelfChecking(exercise);
    if (!selfChecking) await expect(button(page, t.lesson.check)).toBeDisabled();
    await answer(page, exercise, correct, edition);
    if (!selfChecking) await button(page, t.lesson.check).click();
    const failed = selfChecking ? t.lesson.solved : t.lesson.wrong;
    await expect(dialog.getByText(correct ? t.lesson.correct : failed)).toBeVisible();
    await expect(dialog.getByText(exercise.explanation)).toBeVisible();
    await expect(dialog.getByText(`${exercise.reference} (${bible})`)).toBeVisible();
    if (correct || isRetry) done++;
    await expect(dialog.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(done));
    await button(page, t.lesson.continue).scrollIntoViewIfNeeded();
    await expectGoodLayout(page, t.lesson.continue);
    await button(page, t.lesson.continue).click();
  }
  await expect(page.getByRole('heading', { name: t.summary.title })).toBeVisible();
  await expectGoodLayout(page, t.lesson.backToMap);
}
