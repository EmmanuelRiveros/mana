import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname } from 'node:path';
import { INITIAL_PROGRESS } from '../src/lib/progress';
import {
  button,
  chooseRoute,
  english,
  exodusLessons,
  lessonNode,
  play,
  skipGuide,
  spanish,
  turnOffAutoRead,
} from './helpers';

const DIST = new URL('../dist/', import.meta.url);
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

for (const [locale, edition] of [
  ['es-MX', spanish],
  ['en-US', english],
] as const) {
  test.describe(locale, () => {
    test.use({ locale });

    test('después de la primera visita se juega una lección sin conexión', async ({ page, context }) => {
      await skipGuide(page);
      await page.goto('/');
      await page.evaluate(() => navigator.serviceWorker.ready);
      await context.setOffline(true);
      await page.reload();
      const { exercises } = edition.lessons[0];
      await lessonNode(page, edition.lessons[0]).click();
      await play(page, exercises, Array<boolean>(exercises.length).fill(true), true, edition);
    });
  });
}

test('los audios no se descargan al instalar, y cada uno queda guardado al escucharlo', async ({
  page,
  context,
}) => {
  expect(await readFile(new URL('sw.js', DIST), 'utf8')).not.toMatch(/url:"audio\//);
  const [lesson] = exodusLessons;
  const { t, routes } = spanish;
  const listen = button(page, t.speech.verse(lesson.verseRef));
  const stop = button(page, t.speech.stop);
  const saved = () =>
    page.evaluate(async () => (await (await caches.open('mana-audio-2')).keys()).map(({ url }) => url));
  await turnOffAutoRead(page);
  await skipGuide(page);
  await page.goto('/');
  // También en la primera visita, en cuanto la app termina de instalarse.
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  expect(await saved()).toEqual([]);
  await chooseRoute(page, routes[1]);
  await lessonNode(page, lesson).click();
  await listen.click();
  await expect.poll(saved).toEqual([expect.stringContaining(`/audio/es/${lesson.id}-verse.mp3`)]);

  await context.setOffline(true);
  await page.reload();
  await lessonNode(page, lesson).click();
  const audio = page.waitForResponse(`**/audio/es/${lesson.id}-verse.mp3`);
  await listen.click();
  expect((await audio).ok()).toBe(true);
  await expect(stop).toBeVisible();
});

test('los cuadros no se descargan al instalar, y cada uno queda guardado al verlo', async ({
  page,
  context,
}) => {
  expect(await readFile(new URL('sw.js', DIST), 'utf8')).not.toMatch(/url:"art\//);
  const lesson = exodusLessons.find(({ artworkPlacement }) => artworkPlacement === 'intro')!;
  const saved = () =>
    page.evaluate(async () => (await (await caches.open('mana-art-1')).keys()).map(({ url }) => url));
  await page.addInitScript(
    (saved) => localStorage.setItem('mana-progress', saved),
    JSON.stringify({
      version: 3,
      state: { ...INITIAL_PROGRESS, completedLessonIds: exodusLessons.map(({ id }) => id) },
    }),
  );
  const openLesson = async () => {
    await chooseRoute(page, spanish.routes[1]);
    await lessonNode(page, lesson).click();
  };
  const painting = page.locator(`[data-artwork="${lesson.artworkId}"] img`);
  const isLoaded = () =>
    painting.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0);
  await skipGuide(page);
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  expect(await saved()).toEqual([]);
  await openLesson();
  await expect.poll(saved).toEqual([expect.stringContaining(`/art/${lesson.artworkId}.webp`)]);

  await context.setOffline(true);
  await page.reload();
  await openLesson();
  await expect.poll(isLoaded).toBe(true);
});

test('los pasajes no se descargan al instalar, y quedan guardados al abrir una lección', async ({
  page,
  context,
}) => {
  expect(await readFile(new URL('sw.js', DIST), 'utf8')).not.toMatch(/url:"passages\//);
  const [lesson] = spanish.lessons;
  const saved = () =>
    page.evaluate(async () => (await (await caches.open('mana-passages-1')).keys()).map(({ url }) => url));
  await turnOffAutoRead(page);
  await skipGuide(page);
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  expect(await saved()).toEqual([]);
  await lessonNode(page, lesson).click();
  await expect.poll(saved).toEqual([expect.stringContaining('/passages/es.json')]);

  await context.setOffline(true);
  await page.reload();
  await lessonNode(page, lesson).click();
  await page.locator('[data-passage-link]').click();
  await expect(page.locator('[data-verse="1"]')).toContainText(lesson.verseText);
});

test('el manifest y todos los íconos están disponibles sin conexión', async ({ page, context }) => {
  await skipGuide(page);
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  const loaded = await page.evaluate(async () => {
    const links = [
      ...document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel="apple-touch-icon"]'),
    ];
    const manifestUrl = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!.href;
    const manifest = await (await fetch(manifestUrl)).json();
    const icons: { src: string; sizes: string }[] = manifest.icons;
    const size = async (src: string) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    };
    return {
      display: manifest.display,
      orientation: manifest.orientation,
      declared: icons.map((icon) => icon.sizes),
      real: await Promise.all(icons.map((icon) => size(new URL(icon.src, manifestUrl).href))),
      links: (await Promise.all(links.map((link) => size(link.href)))).length,
    };
  });
  expect(loaded).toEqual({
    display: 'standalone',
    orientation: 'portrait',
    declared: ['192x192', '512x512', '512x512'],
    real: ['192x192', '512x512', '512x512'],
    links: 2,
  });
});

/** Sirve la app compilada y, al llamar a `publish`, una versión nueva que se distingue por su título. */
async function serveWithUpdates() {
  let isNew = false;
  const server = createServer(async (request, response) => {
    const name = new URL(request.url!, 'http://localhost').pathname.slice(1) || 'index.html';
    try {
      let body: string | Buffer = await readFile(new URL(name, DIST));
      if (isNew && name === 'index.html') body = String(body).replace('<title>Maná', '<title>Versión nueva');
      if (isNew && name === 'sw.js')
        body = String(body).replace(/(url:"index\.html",revision:")/, '$1nueva-');
      response
        .writeHead(200, { 'content-type': TYPES[extname(name)], 'cache-control': 'max-age=0' })
        .end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}/`,
    publish: () => (isNew = true),
    close: () => server.close(),
  };
}

/** Chrome a veces tarda varios segundos en pedir la versión nueva, aunque la app se la pida al momento. */
const UPDATE_MS = 30_000;

/** Lo mismo que ocurre al volver a la app desde otra. */
const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

for (const [title, isLate] of [
  ['', false],
  [', aunque otra pestaña la active antes', true],
] as const)
  test(`una versión nueva se instala sola, pero nunca corta una lección${title}`, async ({ context }) => {
    const site = await serveWithUpdates();
    try {
      const page = await context.newPage();
      const other = await context.newPage();
      // workbox-window tarda 200 ms en avisar de una versión en espera: aquí la otra pestaña la activa antes.
      if (isLate)
        await page.addInitScript(() => {
          const original = window.setTimeout;
          window.setTimeout = ((action: TimerHandler, delay?: number, ...rest: unknown[]) =>
            original(action, delay === 200 ? 60_000 : delay, ...rest)) as typeof window.setTimeout;
        });
      await skipGuide(page);
      await skipGuide(other);
      await page.goto(site.url);
      await page.evaluate(() => navigator.serviceWorker.ready);
      // La primera visita se carga de internet; desde la segunda, la app sale de lo guardado.
      await page.reload();
      await other.goto(site.url);
      await lessonNode(page, spanish.lessons[0]).click();
      await button(page, spanish.t.lesson.start).click();

      site.publish();
      await comeBack(other);
      await expect(other).toHaveTitle('Versión nueva', { timeout: UPDATE_MS });

      // Varias veces lo que tarda en volver a intentarlo.
      await page.waitForTimeout(3000);
      await expect(page).toHaveTitle('Maná');
      await expect(page.getByRole('heading', { name: spanish.lessons[0].exercises[0].prompt })).toBeVisible();

      await page.keyboard.press('Escape');
      await button(page, spanish.t.exit.confirm).last().click();
      await expect(page).toHaveTitle('Versión nueva', { timeout: UPDATE_MS });
    } finally {
      site.close();
    }
  });
