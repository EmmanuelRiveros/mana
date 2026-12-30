import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GlossaryEntry } from '../src/types/glossary';
import {
  button,
  chooseRouteOf,
  english,
  expectNoOverflow,
  lessonNode,
  openApp,
  portuguese,
  spanish,
} from './helpers';

const EDITIONS = [
  { ...spanish, folder: '' },
  { ...english, folder: 'en/' },
  { ...portuguese, folder: 'pt/' },
].map((edition) => {
  const path = new URL(`../src/data/${edition.folder}glossary.json`, import.meta.url);
  const glossary: GlossaryEntry[] = JSON.parse(readFileSync(path, 'utf8'));
  return { ...edition, places: glossary.filter(({ category }) => category === 'place') };
});
type Edition = (typeof EDITIONS)[number];
const [edition] = EDITIONS;

const pin = (page: Page, id: string) => page.locator(`[data-place="${id}"]`);
const map = (page: Page, region: string) => page.locator(`[data-map="${region}"]`);
const card = (page: Page) => page.locator('[data-place-card]');
const placeOf = ({ places }: Edition, id: string) => places.find((place) => place.id === id)!;
const sheet = (page: Page, { title }: GlossaryEntry) =>
  page.getByRole('dialog', { name: title, exact: true });

async function openExplore(page: Page, { language, lessons, t }: Edition) {
  await page.addInitScript(
    ([progress, settings]) => {
      localStorage.setItem('mana-progress', progress);
      localStorage.setItem('mana-settings', settings);
    },
    [
      JSON.stringify({ version: 3, state: { completedLessonIds: lessons.map(({ id }) => id) } }),
      JSON.stringify({ version: 2, state: { language, soundOn: false, autoRead: false } }),
    ],
  );
  const problems = await openApp(page);
  await button(page, t.nav.explore).click();
  return problems;
}

/** Los lugares se pueden tocar con comodidad y ni ellos ni sus nombres se pisan. */
async function expectClearPins(page: Page, count: number) {
  await expect(page.locator('[data-place]')).toHaveCount(count);
  const { sizes, clashes } = await page.evaluate(() => {
    const frame = document.querySelector('[data-map]')!.getBoundingClientRect();
    const pins = [...document.querySelectorAll('[data-place]')];
    const overlap = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    const names = [
      ...pins.map((pin) => pin.firstElementChild!),
      ...document.querySelectorAll('[data-map] text'),
    ];
    const clashes: string[] = [];
    for (const group of [pins, names]) {
      const boxes = group.map((element) => element.getBoundingClientRect());
      boxes.forEach((box, index) => {
        if (box.left < frame.left - 1 || box.right > frame.right + 1)
          clashes.push(`${group[index].textContent} se sale`);
        boxes.slice(index + 1).forEach((other, offset) => {
          if (overlap(box, other))
            clashes.push(`${group[index].textContent} pisa ${group[index + 1 + offset].textContent}`);
        });
      });
    }
    return {
      sizes: pins
        .map((pin) => pin.getBoundingClientRect())
        .map(({ width, height }) => Math.min(width, height)),
      clashes,
    };
  });
  expect(clashes).toEqual([]);
  for (const size of sizes) expect(size).toBeGreaterThanOrEqual(43.9);
}

for (const language of EDITIONS) {
  const { t, name, places } = language;

  test(`el mapa cambia de región, y Jericó enseña su mini-mapa y su subida (${name})`, async ({ page }) => {
    const [jericho, jerusalem] = ['jerico', 'jerusalen'].map((id) => placeOf(language, id));
    const distance = t.glossary.distance(27);
    const problems = await openExplore(page, language);
    await button(page, t.explore.view.map).click();
    await expect(button(page, t.explore.view.map)).toHaveAttribute('aria-pressed', 'true');
    await expect(map(page, 'holy_land')).toBeVisible();
    await expect(page.getByText(t.explore.mapHint)).toBeVisible();
    const inRegion = (region: string) => places.filter(({ mapRegion }) => mapRegion === region);
    await expectClearPins(page, inRegion('holy_land').length);

    await button(page, t.explore.region.near_east).click();
    await expect(map(page, 'near_east')).toBeVisible();
    await expectClearPins(page, inRegion('near_east').length);
    await expectNoOverflow(page);
    for (const place of inRegion('near_east')) {
      await pin(page, place.id).click();
      await expect(card(page).getByRole('heading', { name: place.title })).toBeVisible();
    }

    await button(page, t.explore.region.holy_land).click();
    await expect(card(page)).toHaveCount(0);
    await button(page, jericho.title).click();
    await expect(pin(page, 'jerico')).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page)).toBeInViewport({ ratio: 0.99 });
    await expect(card(page)).toContainText(jericho.nickname!);
    await expect(card(page)).toContainText(jericho.shortDef);
    await expect(map(page, 'holy_land').locator('[data-route]')).toHaveCount(1);

    await card(page).getByRole('button', { name: t.glossary.readMore }).click();
    const dialog = sheet(page, jericho);
    const mini = dialog.getByRole('img', {
      name: t.glossary.routeMapOf(jericho.title, jerusalem.title, distance),
    });
    await expect(mini).toBeVisible();
    await expect(mini.locator('[data-route]')).toHaveCount(1);
    await expect(dialog.getByText(distance).first()).toBeVisible();
    const profile = dialog.locator('[data-elevation-profile]');
    await profile.scrollIntoViewIfNeeded();
    await expect(profile.getByRole('img', { name: '~\u202f−250 m' })).toBeVisible();
    await expect(profile.getByRole('img', { name: '~\u202f+750 m' })).toBeVisible();
    await expect(profile.getByText(t.glossary.seaLevel)).toBeVisible();
    await expectNoOverflow(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(card(page).getByRole('button')).toBeFocused();
    expect(problems).toEqual([]);
  });
}

const { t } = edition;

test('desde una ficha de la lista, el mini-mapa y su botón llevan al mapa enfocado en ese lugar', async ({
  page,
}) => {
  const problems = await openExplore(page, edition);
  const ararat = placeOf(edition, 'ararat');
  const openArarat = () =>
    page.locator('main li').getByRole('button').filter({ hasText: ararat.shortDef }).click();
  for (const open of [
    () => button(page, t.glossary.showOnMap).click(),
    () => page.locator('[data-mini-map="ararat"]').click(),
  ]) {
    await button(page, t.explore.view.list).click();
    await openArarat();
    await open();
    await expect(sheet(page, ararat)).toHaveCount(0);
    await expect(map(page, 'near_east')).toBeInViewport();
    await expect(pin(page, 'ararat')).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page)).toContainText(ararat.title);
    await expect(page.getByRole('group', { name: t.explore.region.near_east })).toBeFocused();
  }
  // Al volver a la pestaña sigue igual.
  await button(page, t.nav.profile).click();
  await button(page, t.nav.explore).click();
  await expect(card(page)).toContainText(ararat.title);
  expect(problems).toEqual([]);
});

test('dentro de una lección, la ficha enseña el mapa pero no saca de ella', async ({ page }) => {
  const problems = await openExplore(page, edition);
  await button(page, t.nav.learn).click();
  const lesson = edition.lessons.find(({ id }) => id === 'e2-l2')!;
  await chooseRouteOf(page, lesson);
  await lessonNode(page, lesson).click();
  await page.locator('[data-glossary-term="jerico"]').click();
  await button(page, t.glossary.readMore).click();
  await expect(page.locator('[data-mini-map="jerico"] [data-route]')).toHaveCount(1);
  await expect(button(page, t.glossary.showOnMap)).toHaveCount(0);
  await page.locator('[data-mini-map="jerico"]').click();
  await expect(sheet(page, placeOf(edition, 'jerico'))).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, t.lesson.start)).toBeVisible();
  expect(problems).toEqual([]);
});

test('el globo no tapa «Comenzar práctica» si cabe en otro sitio', async ({ page }) => {
  await openExplore(page, edition);
  await button(page, t.nav.learn).click();
  const lesson = edition.lessons.find(({ id }) => id === 'e2-l2')!;
  await chooseRouteOf(page, lesson);
  await lessonNode(page, lesson).click();
  const term = page.locator('[data-glossary-term="jerico"]');
  await term.click();
  const peek = page.locator('[data-glossary-peek] > div');
  await expect(peek).toHaveCSS('opacity', '1');
  const [box, word, start] = await Promise.all(
    [peek, term, button(page, t.lesson.start)].map(async (item) => (await item.boundingBox())!),
  );
  const room = Math.max(word.y, start.y - word.y - word.height);
  // En pantallas muy bajas no cabe en ningún lado: ahí basta con que se vea entero.
  if (room > box.height + 40) expect(box.y + box.height).toBeLessThanOrEqual(start.y);
  await expect(peek).toBeInViewport({ ratio: 0.99 });
});

test('los filtros van en una sola fila que se desliza, y el elegido se ve entero', async ({ page }) => {
  await openExplore(page, edition);
  const filters = page.getByRole('group', { name: t.explore.filters }).getByRole('button');
  const tops = await filters.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
  await filters.last().click();
  await expect(filters.last()).toBeInViewport({ ratio: 0.99 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('el mapa cabe y se lee con la letra más grande', async ({ page }) => {
  await openExplore(page, edition);
  await button(page, t.explore.view.map).click();
  // Con 150 % no caben todos los nombres en un teléfono chico: los de las aguas se apartan.
  for (const size of [125, 150]) {
    await page.addStyleTag({ content: `html { font-size: ${size}% }` });
    for (const region of ['near_east', 'holy_land'] as const) {
      await button(page, t.explore.region[region]).click();
      await expect(map(page, region)).toBeVisible();
      await expectClearPins(page, edition.places.filter(({ mapRegion }) => mapRegion === region).length);
    }
    await expectNoOverflow(page);
  }
});

test('el mapa funciona sin conexión y sin pedir nada a otros sitios', async ({ page, context, baseURL }) => {
  const outside: string[] = [];
  page.on('request', (request) => void (request.url().startsWith(baseURL!) || outside.push(request.url())));
  await openExplore(page, edition);
  await context.setOffline(true);
  await button(page, t.explore.view.map).click();
  await expect(pin(page, 'jerico')).toBeVisible();
  expect(outside).toEqual([]);
});
