import { expect, test, type Page } from '@playwright/test';
import type { InProgressLesson } from '../src/lib/continueLesson';
import type { Exercise } from '../src/types/lesson';
import {
  answer,
  button,
  chooseRoute,
  continueButton,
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
  verseCard,
} from './helpers';

const { t } = spanish;
const [genesis, exodus, joshua] = spanish.routes;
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

test('quien no ha empezado ve «Empezar», y después «Continuar» retoma el ejercicio exacto', async ({
  page,
}) => {
  const [lesson, next] = lessons;
  const problems = await openApp(page, null);
  const dialog = page.getByRole('dialog');
  const start = t.continueBar.label(t.continueBar.start, lesson.title, genesis.title, null);
  await expect(continueButton(page)).toHaveAccessibleName(start);
  await expectNoOverflow(page);

  // Ver la intro y volver no es empezar.
  await continueButton(page).click();
  await expect(dialog.getByText(lesson.verseText)).toBeVisible();
  await button(page, t.exit.open).click();
  await expect(dialog).toHaveCount(0);
  await expect(continueButton(page)).toHaveAccessibleName(start);

  // Empieza por la ruta que esté abierta.
  await chooseRoute(page, exodus);
  await expect(continueButton(page)).toContainText(exodusLessons[0].title);
  await chooseRoute(page, genesis);

  await continueButton(page).click();
  await button(page, t.lesson.start).click();
  await solve(page, lesson.exercises[0], false);
  await solve(page, lesson.exercises[1], true);
  await button(page, t.exit.open).click();
  await expect(dialog.getByText(t.exit.savedDetail)).toBeVisible();
  await button(page, t.exit.confirm).last().click();
  await expect(continueButton(page)).toContainText('1/4');

  // Sigue ahí al volver a abrir la app, con lo fallado pendiente de repaso.
  await page.reload();
  await expect(continueButton(page)).toHaveAccessibleName(
    t.continueBar.label(t.continueBar.resume, lesson.title, genesis.title, t.continueBar.progress(1, 4)),
  );
  await expectNoOverflow(page);
  await continueButton(page).click();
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
  await expect(continueButton(page)).toHaveAccessibleName(
    t.continueBar.label(t.continueBar.next, next.title, genesis.title, null),
  );
  await continueButton(page).click();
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
  await continueButton(page).click();
  await expect(
    page.getByRole('dialog').getByRole('heading', { name: lesson.exercises[1].prompt }),
  ).toBeVisible();
});

test('con el libro completo, «Continuar» lleva al siguiente y el mapa lo sigue', async ({ page }) => {
  // Un progreso guardado antes de que existiera «Continuar».
  const problems = await openWith(page, { completedLessonIds: idsOf(exodusLessons) });
  const [first, second] = spanish.lessonsOf(joshua);
  await expect(routePicker(page)).toContainText(exodus.title);
  await expect(continueButton(page)).toHaveAccessibleName(
    t.continueBar.label(t.continueBar.next, first.title, joshua.title, null),
  );
  await continueButton(page).click();
  await play(page, first.exercises, [true, true, true, true]);
  await button(page, t.lesson.backToMap).click();
  await expect(routePicker(page)).toContainText(joshua.title);
  await expect(continueButton(page)).toContainText(second.title);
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
  await expect(continueButton(page)).toHaveAccessibleName(
    t.continueBar.label(t.continueBar.next, exodusLessons[1].title, exodus.title, null),
  );
  await continueButton(page).click();
  await play(page, exodusLessons[1].exercises, [true, true, true, true]);
  expect(problems).toEqual([]);
});

test('sin vidas se sigue una lección a medias, pero no se empieza otra', async ({ page }) => {
  const lastLesson = { completedLessonIds: [exodusLessons[0].id], inProgressLesson: halfway };
  await openWith(page, { ...lastLesson, hearts: 0 });
  await continueButton(page).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(t.lesson.practiceMode)).toBeVisible();
  await solve(page, exodusLessons[1].exercises[2], true);
  await solve(page, exodusLessons[1].exercises[3], true);
  await button(page, t.lesson.backToMap).click();
  await continueButton(page).click();
  await expect(dialog.getByRole('heading', { name: t.noHearts.title })).toBeVisible();
});

test('con todo completado no hay «Continuar», ni siquiera al dejar un repaso', async ({ page }) => {
  await openWith(page, { completedLessonIds: idsOf(lessons) });
  await expect(routePicker(page)).toBeVisible();
  await expect(continueButton(page)).toHaveCount(0);
  const last = spanish.lessonsOf(spanish.routes.at(-1)!)[0];
  await lessonNode(page, last).click();
  await button(page, t.lesson.start).click();
  await button(page, t.exit.open).click();
  await expect(page.getByRole('dialog').getByText(t.exit.detail)).toBeVisible();
  await button(page, t.exit.confirm).last().click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(continueButton(page)).toHaveCount(0);
});

/** Lo que mide el botón y dónde quedan la cabecera y la barra de pestañas. */
async function measure(page: Page) {
  const main = (await continueButton(page).boundingBox())!;
  const nav = (await page.getByRole('navigation').boundingBox())!;
  const header = (await page.locator('header').first().boundingBox())!;
  return { main, nav, headerEnd: header.y + header.height };
}

for (const edition of [spanish, english, portuguese]) {
  test(`el botón principal queda fijo sobre las pestañas y no tapa ninguna lección (${edition.language})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const problems = await openWith(
      page,
      { completedLessonIds: [exodusLessons[0].id], inProgressLesson: halfway },
      edition.language,
    );
    const main = continueButton(page);
    const lesson = edition.lessons.find(({ id }) => id === halfway.lessonId)!;
    const { resume, label, progress } = edition.t.continueBar;
    await expect(main).toHaveAccessibleName(
      label(resume, lesson.title, edition.routes[1].title, progress(2, 4)),
    );
    const lastNode = lessonNode(page, edition.lessonsOf(edition.routes[1]).at(-1)!);

    // También con la letra más grande en el teléfono.
    for (const fontSize of ['16px', '20px']) {
      await page.evaluate((size) => (document.documentElement.style.fontSize = size), fontSize);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(main).toContainText(resume);
      await expect(main).toContainText(`${lesson.title} · 2/4`);
      await expect(main).toBeInViewport({ ratio: 0.99 });
      await expectNoOverflow(page);
      const isClipped = await main.evaluate((element) => element.scrollHeight > element.clientHeight);
      expect(isClipped).toBe(false);
      const top = await measure(page);
      expect(top.main.height).toBeGreaterThanOrEqual(52);
      expect(top.main.y + top.main.height).toBeLessThanOrEqual(top.nav.y);

      // Al final de la página, el botón no se ha movido y la última lección se ve entera por encima.
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const end = await measure(page);
      // El navegador redondea a medio píxel al desplazarse.
      expect(Math.abs(end.main.y - top.main.y)).toBeLessThanOrEqual(1);
      const node = (await lastNode.boundingBox())!;
      expect(node.y + node.height).toBeLessThanOrEqual(end.main.y);
    }

    await main.focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('dialog').getByRole('heading', { name: lesson.exercises[2].prompt }),
    ).toBeVisible();
    expect(problems).toEqual([]);
  });

  test(`la tarjeta del versículo dice qué hacer y cambia al completarlo (${edition.language})`, async ({
    page,
  }) => {
    const problems = await openWith(page, { completedLessonIds: [exodusLessons[0].id] }, edition.language);
    const { cardTitle, practice, done, again } = edition.t.dailyVerse;
    const card = verseCard(page);
    const text = await card.innerText();
    const verse = edition.dailyVerses.find((candidate) => text.includes(candidate.text))!;
    await expect(card.getByRole('heading', { name: cardTitle })).toBeVisible();
    await expect(card).not.toContainText(done);
    const action = card.getByRole('button', { name: practice, exact: true });
    expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expectNoOverflow(page);

    // Tocar el texto también lo abre.
    await card.click({ position: { x: 40, y: 70 } });
    await play(page, verse.exercises, [true, true], true, edition);
    await button(page, edition.t.lesson.backToMap).click();
    await expect(card).toContainText(done);
    await expect(card).toContainText(verse.text);
    await expect(action).toHaveCount(0);
    const reopen = card.getByRole('button', { name: again, exact: true });
    expect((await reopen.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expectNoOverflow(page);
    await reopen.click();
    await expect(page.getByRole('dialog').getByText(verse.text)).toBeVisible();
    expect(problems).toEqual([]);
  });
}

test('el botón principal solo está en Aprender, y con el teclado no tapa las lecciones', async ({ page }) => {
  await openWith(page, { completedLessonIds: idsOf(exodusLessons) });
  await expect(continueButton(page)).toContainText(t.continueBar.next);
  for (const lesson of exodusLessons) {
    await lessonNode(page, lesson).focus();
    const { main, headerEnd } = await measure(page);
    const node = (await lessonNode(page, lesson).boundingBox())!;
    expect(node.y + node.height).toBeLessThanOrEqual(main.y);
    expect(node.y).toBeGreaterThanOrEqual(headerEnd);
  }
  for (const id of ['verses', 'explore', 'profile'] as const) {
    await button(page, t.nav[id]).click();
    await expect(continueButton(page)).toHaveCount(0);
  }
});
