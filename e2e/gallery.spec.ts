import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { INITIAL_PROGRESS } from '../src/lib/progress';
import type { ArtworkRecord, ArtworkText } from '../src/types/artwork';
import {
  answer,
  button,
  continueButton,
  english,
  expectGoodLayout,
  expectNoOverflow,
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
const [edition] = EDITIONS;

/** «Noé y el arca», la primera lección con cuadro. */
const LESSON_ID = 'g1-l3';
const ARTWORK_ID = 'paloma';

const card = (page: Page, id: string) => page.locator(`[data-gallery-artwork="${id}"]`);
const locked = (page: Page) => page.locator('[data-gallery-locked]');
const viewer = (page: Page) => page.locator('[data-artwork-viewer]');
const note = (page: Page) => page.locator('[data-new-artwork]');

/** Abre la app con esas lecciones completadas y, si se pide, `lessonId` a falta de su último ejercicio. */
async function openWith(
  page: Page,
  { language, lessons, routes }: Edition,
  completedLessonIds: string[],
  almostDone = false,
  lessonId = LESSON_ID,
) {
  const lesson = lessons.find(({ id }) => id === lessonId)!;
  const { id: routeId } = routes.find(({ unitIds }) => unitIds.includes(lesson.unitId))!;
  const exerciseCount = lesson.exercises.length;
  const state = {
    ...INITIAL_PROGRESS,
    completedLessonIds,
    ...(almostDone && {
      lastRouteId: routeId,
      lastLessonId: lesson.id,
      inProgressLesson: {
        routeId,
        lessonId: lesson.id,
        exerciseIndex: exerciseCount - 1,
        exerciseCount,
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
      JSON.stringify({ version: 2, state: { language, soundOn: false, autoRead: false } }),
    ],
  );
  return openApp(page);
}

async function openGallery(page: Page, { t }: Edition) {
  await button(page, t.nav.explore).click();
  await button(page, t.explore.view.gallery).click();
  await expect(button(page, t.explore.view.gallery)).toHaveAttribute('aria-pressed', 'true');
}

for (const edition of EDITIONS) {
  const { t, lessons, routes, texts, name } = edition;
  const lesson = lessons.find(({ id }) => id === LESSON_ID)!;
  const route = routes.find(({ unitIds }) => unitIds.includes(lesson.unitId))!;
  /** Las anteriores, que la abren. Ninguna tiene cuadro. */
  const before = lessons.slice(0, lessons.indexOf(lesson)).map(({ id }) => id);
  const { title, scene, alt } = texts.find(({ id }) => id === ARTWORK_ID)!;
  const { artist, year, sourceUrl, license } = artworks.find(({ id }) => id === ARTWORK_ID)!;

  test(`el cuadro está por descubrir y aparece al completar su lección (${name})`, async ({ page }) => {
    const images: string[] = [];
    page.on('request', (request) => void (request.url().includes('/art/') && images.push(request.url())));
    const problems = await openWith(page, edition, before, true);

    await openGallery(page, edition);
    await expect(page.getByText(t.gallery.discovered(0, artworks.length), { exact: true })).toBeVisible();
    await expect(locked(page)).toHaveCount(artworks.length);
    const place = locked(page).filter({ hasText: t.gallery.foundIn(lesson.title, route.title) });
    await expect(place).toContainText(t.gallery.locked);
    // Sin pistas: ni la imagen, ni el título, ni el autor.
    await expect(page.locator('main img')).toHaveCount(0);
    await expect(place).not.toContainText(artist);
    expect(images).toEqual([]);
    await expectNoOverflow(page);

    await button(page, t.nav.learn).click();
    await continueButton(page).click();
    await answer(page, lesson.exercises.at(-1)!, true, edition);
    await button(page, t.lesson.check).click();
    await button(page, t.lesson.continue).click();
    await expect(note(page)).toContainText(t.gallery.newTitle(1));
    await expect(note(page)).toContainText(t.gallery.newDetail(1));
    await expectGoodLayout(page, t.lesson.backToMap);

    await button(page, t.gallery.open).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('region', { name: t.explore.view.gallery })).toBeFocused();
    await expect(page.getByText(t.gallery.discovered(1, artworks.length), { exact: true })).toBeInViewport();
    await expect(locked(page)).toHaveCount(artworks.length - 1);
    for (const text of [title, artist, year, lesson.title, route.title])
      await expect(card(page, ARTWORK_ID)).toContainText(text);
    await expectNoOverflow(page);

    await card(page, ARTWORK_ID).click();
    await expect(viewer(page).getByAltText(alt)).toBeInViewport({ ratio: 0.99 });
    await expect(viewer(page).getByText(scene)).toBeInViewport({ ratio: 0.99 });
    await expect(viewer(page).getByRole('link', { name: t.artwork.licenses[license] })).toHaveAttribute(
      'href',
      sourceUrl,
    );
    await expectNoOverflow(page);
    await page.keyboard.press('Escape');
    await expect(viewer(page)).toHaveCount(0);
    await expect(card(page, ARTWORK_ID)).toBeFocused();
    expect(problems).toEqual([]);
  });

  test(`Lista, Mapa y Cuadros se leen con la letra grande (${name})`, async ({ page }) => {
    await openWith(
      page,
      edition,
      lessons.map(({ id }) => id),
    );
    await openGallery(page, edition);
    const views = page.getByRole('group', { name: t.explore.viewAs }).getByRole('button');
    await expect(views).toHaveText(Object.values(t.explore.view));
    for (const size of [100, 125, 150]) {
      await page.addStyleTag({ content: `html { font-size: ${size}% }` });
      const boxes = await views.evaluateAll((items) =>
        items.map((item) => ({
          top: item.getBoundingClientRect().top,
          height: item.getBoundingClientRect().height,
        })),
      );
      for (const { height } of boxes) expect(height).toBeGreaterThanOrEqual(44);
      if (size <= 125) expect(new Set(boxes.map(({ top }) => top)).size).toBe(1);
      await expectNoOverflow(page);
    }
  });
}

test('completar «José vendido por sus hermanos» descubre «La túnica de José»', async ({ page }) => {
  const { t, lessons, texts } = edition;
  const lesson = lessons.find(({ id }) => id === 'g2-l3')!;
  const others = lessons.map(({ id }) => id).filter((id) => id !== lesson.id);
  await openWith(page, edition, others, true, lesson.id);
  await openGallery(page, edition);
  await expect(locked(page)).toHaveCount(1);
  await expect(locked(page)).toContainText(lesson.title);

  await button(page, t.nav.learn).click();
  await continueButton(page).click();
  await answer(page, lesson.exercises.at(-1)!, true);
  await button(page, t.lesson.check).click();
  await button(page, t.lesson.continue).click();
  await button(page, t.gallery.open).click();
  await expect(card(page, 'tunica')).toContainText(texts.find(({ id }) => id === 'tunica')!.title);
  await expect(locked(page)).toHaveCount(0);
  await expect(
    page.getByText(t.gallery.discovered(artworks.length, artworks.length), { exact: true }),
  ).toBeVisible();
});

test('las miniaturas cargan, y la que tiene su propio detalle abre el cuadro entero', async ({ page }) => {
  await openWith(
    page,
    edition,
    edition.lessons.map(({ id }) => id),
  );
  await openGallery(page, edition);
  for (const { id, src, thumbnailSrc = src } of artworks) {
    const image = card(page, id).locator('img');
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute('src', new RegExp(`${thumbnailSrc}$`));
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  const { id, src } = artworks.find(({ thumbnailSrc }) => thumbnailSrc)!;
  await card(page, id).click();
  await expect(viewer(page).locator('img')).toHaveAttribute('src', new RegExp(`${src}$`));
});

test('lo completado antes de la galería ya está descubierto, y un repaso no lo anuncia', async ({ page }) => {
  const { t, lessons } = edition;
  const lesson = lessons.find(({ id }) => id === LESSON_ID)!;
  await openWith(page, edition, [LESSON_ID]);
  await openGallery(page, edition);
  await expect(card(page, ARTWORK_ID)).toBeVisible();
  await expect(locked(page)).toHaveCount(artworks.length - 1);

  await button(page, t.nav.learn).click();
  await page.locator('main section').getByRole('button', { name: lesson.title }).click();
  await button(page, t.lesson.start).click();
  for (const exercise of lesson.exercises) {
    await expect(page.getByRole('dialog').getByRole('heading', { name: exercise.prompt })).toBeVisible();
    await answer(page, exercise, true);
    await button(page, t.lesson.check).click();
    await button(page, t.lesson.continue).click();
  }
  await expect(page.getByRole('heading', { name: t.summary.title })).toBeVisible();
  await expect(note(page)).toHaveCount(0);
});

test('seleccionar el texto del visor y soltar fuera no lo cierra; tocar fuera, sí', async ({ page }) => {
  await openWith(page, edition, [LESSON_ID]);
  await openGallery(page, edition);
  await card(page, ARTWORK_ID).click();
  const { scene } = edition.texts.find(({ id }) => id === ARTWORK_ID)!;
  const box = (await viewer(page).getByText(scene).boundingBox())!;
  const inside = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const outside = { x: 4, y: 4 };
  for (const [from, to] of [
    [inside, outside],
    [outside, inside],
  ]) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
    await expect(viewer(page)).toBeVisible();
  }
  await page.mouse.click(4, 4);
  await expect(viewer(page)).toHaveCount(0);
  await expect(card(page, ARTWORK_ID)).toBeFocused();
});

test('sin conexión: lo ya visto sigue en la galería y lo demás lo explica', async ({ page, context }) => {
  // El reloj simulado detiene los reintentos del service worker: aquí va el de verdad.
  await page.addInitScript(
    ([progress, settings]) => {
      localStorage.setItem('mana-progress', progress);
      localStorage.setItem('mana-settings', settings);
    },
    [
      JSON.stringify({
        version: 3,
        state: { ...INITIAL_PROGRESS, completedLessonIds: [LESSON_ID, 'h2-l1'] },
      }),
      JSON.stringify({ version: 2, state: { language: 'es', soundOn: false, guideSeen: true } }),
    ],
  );
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.evaluate((id) => fetch(`/art/${id}.webp`).then((response) => response.blob()), ARTWORK_ID);
  await expect
    .poll(() => page.evaluate(async () => (await (await caches.open('mana-art-1')).keys()).length))
    .toBe(1);
  await context.setOffline(true);
  await page.reload();
  await openGallery(page, edition);
  const image = card(page, ARTWORK_ID).locator('img');
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await card(page, 'saulo').scrollIntoViewIfNeeded();
  await expect(card(page, 'saulo')).toContainText(edition.t.gallery.failed);
  await expect(card(page, 'saulo')).toBeDisabled();
});
