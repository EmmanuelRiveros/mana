import { expect, test, type Page } from '@playwright/test';
import type { InProgressLesson } from '../src/lib/continueLesson';
import type { Exercise } from '../src/types/lesson';
import {
  answer,
  button,
  continueCard,
  english,
  exodusLessons,
  expectGoodLayout,
  expectNoOverflow,
  lessonNode,
  lessons,
  openApp,
  play,
  portuguese,
  routePicker,
  spanish,
  stat,
} from './helpers';

const { t } = spanish;
const [genesis, exodus] = spanish.routes;
const idsOf = (list: typeof lessons) => list.map((lesson) => lesson.id);

/** Abre la app con un progreso ya guardado, sin los campos de la última lección salvo que se den. */
async function openWith(page: Page, state: object, language = 'es') {
  const progress = {
    xp: 25,
    streak: 1,
    bestStreak: 1,
    lastStudyDate: '2026-12-22',
    hearts: 10,
    heartsUpdatedAt: Date.parse('2026-12-22T17:55:00Z'),
    completedLessonIds: [],
    lastDailyVerseDate: null,
    completedVerseIds: [],
    ...state,
  };
  await page.addInitScript(
    ([progress, settings]) => {
      if (localStorage.getItem('mana-progress')) return;
      localStorage.setItem('mana-progress', progress);
      localStorage.setItem('mana-settings', settings);
    },
    [
      JSON.stringify({ version: 3, state: progress }),
      JSON.stringify({ version: 2, state: { language, soundOn: false } }),
    ],
  );
  return openApp(page);
}

/** Contesta el ejercicio que se ve y pasa al siguiente. */
async function solve(page: Page, exercise: Exercise, correct: boolean) {
  await expect(page.getByRole('dialog').getByRole('heading', { name: exercise.prompt })).toBeVisible();
  await answer(page, exercise, correct);
  await button(page, t.lesson.check).click();
  await button(page, t.lesson.continue).click();
}

test('«Continuar» no aparece hasta empezar una lección, y retoma el ejercicio exacto', async ({ page }) => {
  const [lesson, next] = lessons;
  const problems = await openApp(page, null);
  const dialog = page.getByRole('dialog');
  await expect(routePicker(page)).toBeVisible();
  await expect(continueCard(page)).toHaveCount(0);

  // Ver la intro y volver no es empezar.
  await lessonNode(page, lesson).click();
  await button(page, t.exit.open).click();
  await expect(dialog).toHaveCount(0);
  await expect(continueCard(page)).toHaveCount(0);

  await lessonNode(page, lesson).click();
  await button(page, t.lesson.start).click();
  await solve(page, lesson.exercises[0], false);
  await solve(page, lesson.exercises[1], true);
  await button(page, t.exit.open).click();
  await expect(dialog.getByText(t.exit.savedDetail)).toBeVisible();
  await button(page, t.exit.confirm).last().click();
  await expect(continueCard(page)).toContainText('1/4');

  // Sigue ahí al volver a abrir la app, con lo fallado pendiente de repaso.
  await page.reload();
  await expect(continueCard(page)).toHaveAccessibleName(
    t.continueCard.label(lesson.title, genesis.title, t.continueCard.progress(1, 4)),
  );
  await expectNoOverflow(page);
  await continueCard(page).click();
  await expect(dialog.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await solve(page, lesson.exercises[2], true);
  await solve(page, lesson.exercises[3], true);
  await expect(dialog.getByText(t.lesson.retry, { exact: true })).toBeVisible();
  await solve(page, lesson.exercises[0], true);
  await expect(dialog.getByRole('heading', { name: t.summary.title })).toBeVisible();
  await expect(dialog.getByText('75 %')).toBeVisible();
  await expect(dialog.getByText(`+${lesson.xpReward}`)).toBeVisible();
  await button(page, t.lesson.backToMap).click();
  await stat(page, /^Vidas: 9 de 10/);

  // Terminada, toca la siguiente, desde su intro.
  await expect(continueCard(page)).toHaveAccessibleName(
    t.continueCard.label(next.title, genesis.title, null),
  );
  await continueCard(page).click();
  await expect(dialog.getByText(next.verseText)).toBeVisible();
  await expectGoodLayout(page, t.lesson.start);
  expect(problems).toEqual([]);
});

test('cerrar la app tras fallar no deja contestar otra vez ese ejercicio', async ({ page }) => {
  const [lesson] = lessons;
  await openApp(page, null);
  await lessonNode(page, lesson).click();
  await button(page, t.lesson.start).click();
  await answer(page, lesson.exercises[0], false);
  await button(page, t.lesson.check).click();
  await expect(page.getByRole('dialog').getByText(t.lesson.wrong)).toBeVisible();
  await page.reload();
  await continueCard(page).click();
  await expect(
    page.getByRole('dialog').getByRole('heading', { name: lesson.exercises[1].prompt }),
  ).toBeVisible();
});

test('con la ruta completa, «Continuar» lleva a otra ruta y el mapa la sigue', async ({ page }) => {
  // Un progreso guardado antes de que existiera «Continuar».
  const problems = await openWith(page, { completedLessonIds: idsOf(exodusLessons) });
  await expect(routePicker(page)).toContainText(exodus.title);
  await expect(continueCard(page)).toHaveAccessibleName(
    t.continueCard.label(lessons[0].title, genesis.title, null),
  );
  await continueCard(page).click();
  await play(page, lessons[0].exercises, [true, true, true, true]);
  await button(page, t.lesson.backToMap).click();
  await expect(routePicker(page)).toContainText(genesis.title);
  await expect(continueCard(page)).toContainText(lessons[1].title);
  expect(problems).toEqual([]);
});

const halfway: InProgressLesson = {
  routeId: exodus.id,
  lessonId: exodusLessons[1].id,
  exerciseIndex: 2,
  exerciseCount: 4,
  failedIndexes: [],
};

test('si la lección a medias cambió, se abre desde el inicio', async ({ page }) => {
  const problems = await openWith(page, {
    completedLessonIds: [exodusLessons[0].id],
    inProgressLesson: { ...halfway, exerciseCount: 6 },
  });
  await expect(continueCard(page)).toHaveAccessibleName(
    t.continueCard.label(exodusLessons[1].title, exodus.title, null),
  );
  await continueCard(page).click();
  await play(page, exodusLessons[1].exercises, [true, true, true, true]);
  expect(problems).toEqual([]);
});

test('sin vidas se sigue una lección a medias, pero no se empieza otra', async ({ page }) => {
  const lastLesson = { completedLessonIds: [exodusLessons[0].id], inProgressLesson: halfway };
  await openWith(page, { ...lastLesson, hearts: 0 });
  await continueCard(page).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(t.lesson.practiceMode)).toBeVisible();
  await solve(page, exodusLessons[1].exercises[2], true);
  await solve(page, exodusLessons[1].exercises[3], true);
  await button(page, t.lesson.backToMap).click();
  await continueCard(page).click();
  await expect(dialog.getByRole('heading', { name: t.noHearts.title })).toBeVisible();
});

test('con todo completado no hay «Continuar», ni siquiera al dejar un repaso', async ({ page }) => {
  await openWith(page, { completedLessonIds: idsOf(lessons) });
  await expect(routePicker(page)).toBeVisible();
  await expect(continueCard(page)).toHaveCount(0);
  const last = spanish.lessonsOf(spanish.routes.at(-1)!)[0];
  await lessonNode(page, last).click();
  await button(page, t.lesson.start).click();
  await button(page, t.exit.open).click();
  await expect(page.getByRole('dialog').getByText(t.exit.detail)).toBeVisible();
  await button(page, t.exit.confirm).last().click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(continueCard(page)).toHaveCount(0);
});

for (const edition of [spanish, english, portuguese]) {
  test(`«Continuar» va entre el versículo y la ruta, y se ve entero (${edition.language})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const problems = await openWith(
      page,
      { completedLessonIds: [exodusLessons[0].id], inProgressLesson: halfway },
      edition.language,
    );
    const card = continueCard(page);
    const lesson = edition.lessons.find(({ id }) => id === halfway.lessonId)!;
    const { title, label, progress } = edition.t.continueCard;
    await expect(card).toContainText(title);
    await expect(card).toHaveAccessibleName(label(lesson.title, edition.routes[1].title, progress(2, 4)));
    await expectNoOverflow(page);
    const order = await page
      .locator('main > button')
      .evaluateAll((all) => all.map((element) => element.hasAttribute('data-continue')));
    expect(order).toEqual([false, true, false]);
    // Con el teclado queda a la vista, sin que lo tapen la cabecera ni la barra de abajo.
    await card.focus();
    const box = (await card.boundingBox())!;
    const header = (await page.locator('header').first().boundingBox())!;
    const nav = (await page.getByRole('navigation').boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(box.y + box.height).toBeLessThanOrEqual(nav.y);
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('dialog').getByRole('heading', { name: lesson.exercises[2].prompt }),
    ).toBeVisible();
    expect(problems).toEqual([]);
  });
}
