import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { INITIAL_PROGRESS } from '../src/lib/progress';
import type { ArtworkRecord, ArtworkText } from '../src/types/artwork';
import {
  answer,
  button,
  chooseRoute,
  continueButton,
  english,
  expectGoodLayout,
  expectNoOverflow,
  lessonNode,
  openApp,
  portuguese,
  spanish,
} from './helpers';

const read = (file: string) =>
  JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const artworks: ArtworkRecord[] = read('artworks.json');

const EDITIONS = [
  { ...spanish, texts: read('artworkTexts.json') as ArtworkText[] },
  { ...english, texts: read('en/artworkTexts.json') as ArtworkText[] },
  { ...portuguese, texts: read('pt/artworkTexts.json') as ArtworkText[] },
];
type Edition = (typeof EDITIONS)[number];

const plate = (page: Page) => page.locator('[data-artwork]');
const viewer = (page: Page) => page.locator('[data-artwork-viewer]');

/** Abre la app con todas las lecciones abiertas y, si se da `exerciseIndex`, una a medias en ese ejercicio. */
async function openWith(
  page: Page,
  { language, lessons, routes }: Edition,
  lessonId: string,
  exerciseIndex = 0,
) {
  const lesson = lessons.find(({ id }) => id === lessonId)!;
  const { id: routeId } = routes.find(({ unitIds }) => unitIds.includes(lesson.unitId))!;
  const state = {
    ...INITIAL_PROGRESS,
    completedLessonIds: lessons.filter((other) => other !== lesson).map(({ id }) => id),
    lastRouteId: routeId,
    lastLessonId: lessonId,
    inProgressLesson: {
      routeId,
      lessonId,
      exerciseIndex,
      exerciseCount: lesson.exercises.length,
      failedIndexes: [],
    },
  };
  await page.addInitScript(
    ([progress, settings]) => {
      localStorage.setItem('mana-progress', progress);
      localStorage.setItem('mana-settings', settings);
    },
    [
      JSON.stringify({ version: 3, state }),
      JSON.stringify({ version: 2, state: { language, soundOn: false } }),
    ],
  );
  return openApp(page);
}

/** El cuadro cargó, con las medidas de su ficha, y lleva su texto alternativo y su pie. */
async function expectPlate(page: Page, id: string, { texts }: Edition) {
  const record = artworks.find((artwork) => artwork.id === id)!;
  const { year, width, height } = record;
  const { title, alt, artist = record.artist } = texts.find((text) => text.id === id)!;
  await expect(plate(page)).toHaveAttribute('data-artwork', id);
  await expect(plate(page).locator('figcaption')).toHaveText(`${title} · ${artist} · ${year}`);
  const image = plate(page).getByAltText(alt);
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]))
    .toEqual([width, height]);
}

/** Se abre al tocar el cuadro, se ve entero y se cierra con Escape, con el botón o tocando fuera, sin salir de la lección. */
async function expectViewerWorks(page: Page, { t }: Edition) {
  const open = plate(page).getByRole('button', { name: t.artwork.enlarge });
  const closings = [
    () => page.keyboard.press('Escape'),
    () => button(page, t.close).click(),
    () => page.mouse.click(4, 4),
  ];
  for (const close of closings) {
    await open.click();
    await expect(viewer(page)).toBeVisible();
    await expect(viewer(page).locator('img')).toBeInViewport({ ratio: 0.99 });
    await expect(viewer(page).locator('img')).toHaveCSS('object-fit', 'contain');
    await expect(viewer(page).locator('figcaption')).toBeInViewport({ ratio: 0.99 });
    await expect(button(page, t.close)).toBeInViewport({ ratio: 0.99 });
    await expectNoOverflow(page);
    await close();
    await expect(viewer(page)).toHaveCount(0);
    await expect(open).toBeFocused();
  }
}

for (const edition of EDITIONS) {
  const { t, lessons } = edition;

  for (const lesson of lessons)
    lesson.exercises.forEach((exercise, index) => {
      const { artworkId } = exercise;
      if (!artworkId) return;
      test(`${artworkId}: sale después de responder, nunca antes (${edition.name})`, async ({ page }) => {
        const problems = await openWith(page, edition, lesson.id, index);
        const requests: string[] = [];
        page.on('request', (request) => requests.push(request.url()));
        await continueButton(page).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByRole('heading', { name: exercise.prompt })).toBeVisible();
        await answer(page, exercise, true, edition);
        await expect(button(page, t.lesson.check)).toBeEnabled();
        await expect(plate(page)).toHaveCount(0);
        expect(requests.filter((url) => url.includes('/art/'))).toEqual([]);

        await button(page, t.lesson.check).click();
        await expect(dialog.getByText(exercise.explanation)).toBeVisible();
        await expectPlate(page, artworkId, edition);
        // Sin desplazar nada: el cuadro no empuja «Continuar» fuera de la pantalla.
        await expectGoodLayout(page, t.lesson.continue);
        await expectViewerWorks(page, edition);
        await button(page, t.lesson.continue).click();
        await expect(plate(page)).toHaveCount(0);
        expect(problems).toEqual([]);
      });
    });

  test(`el cuadro de la intro acompaña al versículo (${edition.name})`, async ({ page }) => {
    const lesson = lessons.find(({ artworkPlacement }) => artworkPlacement === 'intro')!;
    const problems = await openWith(page, edition, lesson.id);
    await chooseRoute(page, edition.routes[1], edition);
    await lessonNode(page, lesson).click();
    await expect(page.getByRole('dialog').getByText(lesson.verseText)).toBeInViewport();
    await expectPlate(page, lesson.artworkId!, edition);
    await expectGoodLayout(page, t.lesson.start);
    await expectViewerWorks(page, edition);
    await button(page, t.lesson.start).click();
    await expect(plate(page)).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test(`«Acerca de» enlaza la fuente y la licencia de cada cuadro (${edition.name})`, async ({ page }) => {
    await openWith(page, edition, lessons[0].id);
    await button(page, t.settings.about).click();
    const dialog = page.getByRole('dialog');
    for (const { id, sourceUrl, license, ...record } of artworks) {
      const { title, artist = record.artist } = edition.texts.find((text) => text.id === id)!;
      const item = dialog.getByRole('listitem').filter({ hasText: title });
      await expect(item).toContainText(artist);
      await expect(item.getByRole('link', { name: t.artwork.licenses[license] })).toHaveAttribute(
        'href',
        sourceUrl,
      );
    }
    await expectNoOverflow(page);
  });
}

const [edition] = EDITIONS;
const withArtwork = edition.lessons.find(({ exercises }) => exercises.some(({ artworkId }) => artworkId))!;
const artworkIndex = withArtwork.exercises.findIndex(({ artworkId }) => artworkId);

test('si el cuadro no carga, no queda ningún hueco y la lección sigue', async ({ browser, baseURL }) => {
  // El service worker pediría la imagen por su cuenta y `route` no podría cortarla.
  const { viewport } = test.info().project.use;
  const context = await browser.newContext({ baseURL, viewport, locale: 'es-MX', serviceWorkers: 'block' });
  const page = await context.newPage();
  const crashes: Error[] = [];
  page.on('pageerror', (error) => crashes.push(error));
  await page.route('**/art/**', (route) => route.abort());
  await openWith(page, edition, withArtwork.id, artworkIndex);
  await continueButton(page).click();
  const failed = page.waitForEvent('requestfailed', (request) => request.url().includes('/art/'));
  await answer(page, withArtwork.exercises[artworkIndex], true);
  await button(page, edition.t.lesson.check).click();
  await failed;
  await expect(page.getByText(withArtwork.exercises[artworkIndex].explanation)).toBeVisible();
  await expect(plate(page)).toHaveCount(0);
  await expectGoodLayout(page, edition.t.lesson.continue);
  await button(page, edition.t.lesson.continue).click();
  await expect(button(page, edition.t.lesson.check)).toBeVisible();
  expect(crashes).toEqual([]);
  await context.close();
});
