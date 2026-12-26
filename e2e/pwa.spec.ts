import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname } from 'node:path';
import { button, english, lessonNode, play, spanish } from './helpers';

const DIST = new URL('../dist/', import.meta.url);
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

for (const [locale, edition] of [
  ['es-MX', spanish],
  ['en-US', english],
] as const) {
  test.describe(locale, () => {
    test.use({ locale });

    test('después de la primera visita se juega una lección sin conexión', async ({ page, context }) => {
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

test('el manifest y todos los íconos están disponibles sin conexión', async ({ page, context }) => {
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

/** Lo mismo que ocurre al volver a la app desde otra. */
const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test('una versión nueva se instala sola, pero nunca corta una lección', async ({ context }) => {
  const site = await serveWithUpdates();
  try {
    const page = await context.newPage();
    const other = await context.newPage();
    await page.goto(site.url);
    await page.evaluate(() => navigator.serviceWorker.ready);
    // La primera visita se carga de internet; desde la segunda, la app sale de lo guardado.
    await page.reload();
    await other.goto(site.url);
    await lessonNode(page, spanish.lessons[0]).click();
    await button(page, spanish.t.lesson.start).click();

    site.publish();
    await comeBack(other);
    await expect(other).toHaveTitle('Versión nueva');

    // Varias veces lo que tarda en volver a intentarlo.
    await page.waitForTimeout(3000);
    await expect(page).toHaveTitle('Maná');
    await expect(page.getByRole('heading', { name: spanish.lessons[0].exercises[0].prompt })).toBeVisible();

    await page.keyboard.press('Escape');
    await button(page, spanish.t.exit.confirm).last().click();
    await expect(page).toHaveTitle('Versión nueva');
  } finally {
    site.close();
  }
});
