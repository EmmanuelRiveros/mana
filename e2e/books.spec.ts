import { expect, test, type Page } from '@playwright/test';
import { INITIAL_PROGRESS } from '../src/lib/progress';
import {
  button,
  chooseRoute,
  continueButton,
  english,
  expectNoOverflow,
  lessonNode,
  openApp,
  portuguese,
  routePicker,
  spanish,
} from './helpers';

/** «1 ruta = 1 libro»: el panel de libros, el botón fijo de cada uno y lo guardado antes de separarlos. */

type Edition = typeof spanish;
const routeById = ({ routes }: Edition, id: string) => routes.find((route) => route.id === id)!;
const lessonById = ({ lessons }: Edition, id: string) => lessons.find((lesson) => lesson.id === id)!;

/** Abre la app con esos datos guardados. Los ajustes son de la versión 2, la de las rutas con varios libros. */
async function openSaved(page: Page, progress: object, settings: object) {
  await page.addInitScript(
    ([progress, settings]) => {
      if (localStorage.getItem('mana-progress')) return;
      localStorage.setItem('mana-progress', progress);
      localStorage.setItem('mana-settings', settings);
    },
    [
      JSON.stringify({ version: 3, state: { ...INITIAL_PROGRESS, ...progress } }),
      JSON.stringify({ version: 2, state: { soundOn: false, autoRead: false, ...settings } }),
    ],
  );
  return openApp(page);
}

for (const edition of [spanish, english, portuguese]) {
  const { t, language, routes } = edition;

  test(`el panel agrupa los libros por Testamento y dice cuánto llevas de cada uno (${language})`, async ({
    page,
  }) => {
    const genesis = edition.lessonsOf(routes[0]);
    const done = genesis.slice(0, 2).map(({ id }) => id);
    const problems = await openSaved(page, { completedLessonIds: done }, { language });
    await expect(routePicker(page, edition)).toContainText(`${routes[0].title} · 2/${genesis.length}`);
    expect((await routePicker(page, edition).boundingBox())!.height).toBeGreaterThanOrEqual(48);

    await routePicker(page, edition).click();
    const dialog = page.getByRole('dialog', { name: t.map.routes });
    for (const testament of ['old', 'new'] as const) {
      const books = routes.filter((route) => route.testament === testament);
      const rows = dialog.getByRole('list', { name: t.map.testaments[testament] }).getByRole('button');
      await expect(rows).toHaveCount(books.length);
      for (const [index, book] of books.entries()) {
        const count = book === routes[0] ? 2 : 0;
        await expect(rows.nth(index)).toContainText(book.title);
        await expect(rows.nth(index)).toContainText(
          t.map.routeProgress(count, edition.lessonsOf(book).length),
        );
        expect((await rows.nth(index).boundingBox())!.height).toBeGreaterThanOrEqual(56);
      }
    }
    await expectNoOverflow(page);
    // En un teléfono normal se ven todos los libros a la vez, sin desplazar el panel.
    if (page.viewportSize()!.width === 390)
      expect(await dialog.evaluate((panel) => panel.scrollHeight - panel.clientHeight)).toBe(0);
    await page.evaluate(() => (document.documentElement.style.fontSize = '20px'));
    await expectNoOverflow(page);
    expect(problems).toEqual([]);
  });

  test(`la galería dice el libro de cada cuadro (${language})`, async ({ page }) => {
    const samaritan = lessonById(edition, 'e2-l2');
    const jericho = lessonById(edition, 'u3-l3');
    const problems = await openSaved(page, { completedLessonIds: ['u3-l3'] }, { language });
    await button(page, t.nav.explore).click();
    await button(page, t.explore.view.gallery).click();
    const place = t.gallery.foundIn(samaritan.title, routeById(edition, 'luke').title);
    await expect(page.locator('[data-gallery-locked]').filter({ hasText: place })).toHaveCount(1);
    await expect(page.locator('[data-gallery-artwork="jerico"]')).toContainText(
      `${jericho.title}\u00a0· ${routeById(edition, 'joshua').title}`,
    );
    await expectNoOverflow(page);
    expect(problems).toEqual([]);
  });
}

test('al cambiar de libro, el botón fijo lleva a la lección activa de ese libro', async ({ page }) => {
  const { t } = spanish;
  const [genesis, exodus] = spanish.routes;
  const luke = routeById(spanish, 'luke');
  const inProgressLesson = {
    routeId: 'exodus',
    lessonId: 'u1-l2',
    exerciseIndex: 2,
    exerciseCount: 4,
    failedIndexes: [],
  };
  const problems = await openSaved(
    page,
    {
      completedLessonIds: ['g1-l1', 'lk1-l1', 'e1-l1', 'lk1-l2', 'u1-l4', 'u1-l1', 'u1-l5'],
      lastRouteId: 'exodus',
      inProgressLesson,
    },
    { language: 'es' },
  );
  const { label, next, resume, progress } = t.continueBar;
  const isHalfway = () =>
    expect(continueButton(page)).toHaveAccessibleName(
      label(resume, lessonById(spanish, 'u1-l2').title, exodus.title, progress(2, 4)),
    );
  await isHalfway();
  await chooseRoute(page, genesis);
  await expect(continueButton(page)).toHaveAccessibleName(
    label(next, lessonById(spanish, 'g1-l2').title, genesis.title, null),
  );
  await chooseRoute(page, luke);
  const samaritan = lessonById(spanish, 'e2-l2');
  await expect(continueButton(page)).toHaveAccessibleName(label(next, samaritan.title, luke.title, null));
  await expect(lessonNode(page, samaritan)).toBeEnabled();
  await continueButton(page).click();
  await expect(page.getByRole('dialog').getByText(samaritan.verseText)).toBeVisible();
  await button(page, t.exit.open).click();
  // Mirar otro libro no pierde lo que estaba a medias.
  await chooseRoute(page, exodus);
  await isHalfway();
  expect(problems).toEqual([]);
});

test('quien tenía abierta una ruta que se dividió sigue en su libro, con sus ajustes', async ({ page }) => {
  const { t } = spanish;
  const joshua = routeById(spanish, 'joshua');
  const exodusAndRahab = [...spanish.lessonsOf(spanish.routes[1]).map(({ id }) => id), 'u3-l1'];
  const problems = await openSaved(
    page,
    { xp: 105, completedLessonIds: exodusAndRahab, lastRouteId: 'exodus', lastLessonId: 'u3-l1' },
    { language: 'es', routeId: 'exodus', speechRate: 0.85 },
  );
  await expect(routePicker(page)).toContainText(`${joshua.title} · 1/${spanish.lessonsOf(joshua).length}`);
  await expect(continueButton(page)).toContainText(lessonById(spanish, 'u3-l2').title);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mana-settings')!).state);
  expect(saved).toMatchObject({ routeId: 'joshua', speechRate: 0.85, soundOn: false });
  // Elegir Éxodo después se respeta al volver a abrir la app.
  await chooseRoute(page, spanish.routes[1]);
  await page.reload();
  await expect(routePicker(page)).toContainText(spanish.routes[1].title);
  await expect(page.getByText(t.map.status.completed, { exact: true })).toHaveCount(
    spanish.lessonsOf(spanish.routes[1]).length,
  );
  expect(problems).toEqual([]);
});

test('una copia de cuando los Evangelios eran una sola ruta se importa y abre su libro', async ({ page }) => {
  const { t } = spanish;
  const problems = await openSaved(page, {}, { language: 'es', routeId: 'genesis' });
  await button(page, 'Perfil').click();
  const progress = {
    ...INITIAL_PROGRESS,
    xp: 10,
    completedLessonIds: ['e1-l1'],
    lastRouteId: 'gospels',
    lastLessonId: 'e1-l2',
    inProgressLesson: {
      routeId: 'gospels',
      lessonId: 'e1-l2',
      exerciseIndex: 1,
      exerciseCount: 4,
      failedIndexes: [],
    },
  };
  await page.locator('input[type="file"]').setInputFiles({
    name: 'mana-progreso-2026-12-20.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ app: 'mana', version: 3, progress })),
  });
  await button(page, t.transfer.confirm).click();
  await expect(page.getByText(t.transfer.imported)).toBeVisible();
  await button(page, t.nav.learn).click();
  await expect(routePicker(page)).toContainText('Marcos · 0/');
  await expect(continueButton(page)).toContainText(`${lessonById(spanish, 'e1-l2').title} · 1/4`);
  // Lo completado sigue en su libro, y el botón ofrece primero la lección que se añadió antes.
  await chooseRoute(page, routeById(spanish, 'luke'));
  await expect(page.getByText(t.map.status.completed, { exact: true })).toHaveCount(1);
  await expect(continueButton(page)).toContainText(lessonById(spanish, 'lk1-l1').title);
  expect(problems).toEqual([]);
});
