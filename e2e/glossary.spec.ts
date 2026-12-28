import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { INITIAL_PROGRESS } from '../src/lib/progress';
import type { GlossaryEntry } from '../src/types/glossary';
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

const readGlossary = (folder: string): GlossaryEntry[] =>
  JSON.parse(readFileSync(new URL(`../src/data/${folder}glossary.json`, import.meta.url), 'utf8'));
const EDITIONS = [
  { ...spanish, glossary: readGlossary('') },
  { ...english, glossary: readGlossary('en/') },
  { ...portuguese, glossary: readGlossary('pt/') },
];
type Edition = (typeof EDITIONS)[number];
const [edition] = EDITIONS;

const term = (page: Page, id: string) => page.locator(`[data-glossary-term="${id}"]`);
const peek = (page: Page) => page.locator('[data-glossary-peek]');
const entryOf = ({ glossary }: Edition, id: string) => glossary.find((entry) => entry.id === id)!;
const lessonOf = ({ lessons }: Edition, id: string) => lessons.find((lesson) => lesson.id === id)!;
const sheet = (page: Page, { title }: GlossaryEntry) =>
  page.getByRole('dialog', { name: title, exact: true });

/** Abre la app con todas las lecciones completadas o, si se da `inProgress`, con esa a medias en un ejercicio. */
async function openWith(
  page: Page,
  { language, lessons, routes }: Edition,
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

/** La intro del buen samaritano, que nombra Jerusalén y Jericó. */
async function openSamaritan(page: Page, language: Edition) {
  await chooseRoute(page, language.routes[2], language);
  await lessonNode(page, lessonOf(language, 'e2-l2')).click();
  await expect(button(page, language.t.lesson.start)).toBeVisible();
}

for (const language of EDITIONS) {
  const { t, name } = language;

  test(`tocar una palabra subrayada abre el globo y su ficha sin salir de la lección (${name})`, async ({
    page,
  }) => {
    const jericho = entryOf(language, 'jerico');
    const problems = await openWith(page, language);
    await openSamaritan(page, language);
    const lesson = lessonOf(language, 'e2-l2');
    await expect(term(page, 'jerico')).toHaveCount(1);

    await term(page, 'jerico').click();
    await expect(peek(page)).toContainText(t.glossary.category.place);
    await expect(peek(page).getByRole('heading', { name: jericho.title })).toBeVisible();
    await expect(peek(page).getByText(jericho.shortDef)).toBeInViewport({ ratio: 0.99 });
    await expect(button(page, t.glossary.readMore)).toBeInViewport({ ratio: 0.99 });
    await expectNoOverflow(page);

    await button(page, t.glossary.readMore).click();
    await expect(peek(page)).toHaveCount(0);
    for (const text of [
      jericho.nickname!,
      jericho.etymology!,
      jericho.locationNote!,
      jericho.disclaimer!,
      ...jericho.keyMoments!.flatMap(({ reference, text }) => [reference, text]),
      ...jericho.relatedLessons!.map((id) => lessonOf(language, id).title),
    ]) {
      await expect(sheet(page, jericho).getByText(text, { exact: true })).toBeVisible();
    }
    await expectNoOverflow(page);

    await sheet(page, jericho).getByRole('button', { name: t.close }).click();
    await expect(sheet(page, jericho)).toHaveCount(0);
    await expect(term(page, 'jerico')).toBeFocused();
    await expect(page.getByRole('dialog').getByText(lesson.contextNote)).toBeVisible();
    await expectGoodLayout(page, t.lesson.start);
    await button(page, t.lesson.start).click();
    await expect(page.getByRole('heading', { name: lesson.exercises[0].prompt })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test(`«Explorar» busca sin acentos y filtra por tipo (${name})`, async ({ page }) => {
    const { glossary } = language;
    const problems = await openWith(page, language);
    await button(page, t.nav.explore).click();
    const cards = page.locator('main li');
    await expect(cards).toHaveCount(glossary.length);
    await expectNoOverflow(page);

    const search = page.getByRole('searchbox', { name: t.explore.search });
    const jericho = entryOf(language, 'jerico');
    const [plain, nickname] = [jericho.title, jericho.nickname!].map((text) =>
      text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(),
    );
    await search.fill(plain);
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText(jericho.title);
    await expect(page.getByText(t.explore.results(1), { exact: true })).toBeVisible();
    await search.fill(nickname);
    await expect(cards).toHaveCount(1);

    await button(page, t.explore.category.note).click();
    await expect(cards).toHaveCount(0);
    await expect(page.getByRole('heading', { name: t.explore.emptyTitle })).toBeVisible();
    await search.fill('');
    for (const category of ['place', 'term', 'note'] as const) {
      await button(page, t.explore.category[category]).click();
      await expect(button(page, t.explore.category[category])).toHaveAttribute('aria-pressed', 'true');
      await expect(cards).toHaveText(
        glossary.filter((entry) => entry.category === category).map(({ title }) => new RegExp(title)),
      );
    }

    // El filtro sigue puesto al volver a la pestaña.
    await button(page, t.nav.profile).click();
    await button(page, t.nav.explore).click();
    await expect(cards).toHaveCount(glossary.filter(({ category }) => category === 'note').length);
    await button(page, t.explore.all).click();
    await expect(cards).toHaveCount(glossary.length);

    // Todas las fichas se abren y caben.
    for (const entry of glossary) {
      const card = cards.getByRole('button').filter({ hasText: entry.shortDef });
      await card.click();
      await expect(sheet(page, entry).getByText(entry.keyMoments![0].text)).toBeVisible();
      await expectNoOverflow(page);
      await page.keyboard.press('Escape');
      await expect(sheet(page, entry)).toHaveCount(0);
      await expect(card).toBeFocused();
    }
    expect(problems).toEqual([]);
  });
}

const { t } = edition;

test('el globo se cierra con el botón, tocando fuera o con Escape, y la lección sigue abierta', async ({
  page,
}) => {
  const problems = await openWith(page, edition);
  await openSamaritan(page, edition);
  const { width, height } = page.viewportSize()!;
  const closers = [
    () => peek(page).getByRole('button', { name: t.close }).click(),
    () => page.keyboard.press('Escape'),
    async () => {
      // Se toca el lado de la pantalla donde no está el globo.
      const box = (await peek(page).locator('> div').boundingBox())!;
      const y = box.y > height - (box.y + box.height) ? box.y / 2 : (box.y + box.height + height) / 2;
      await page.mouse.click(width / 2, y);
    },
  ];
  for (const id of ['jerusalen', 'jerico'])
    for (const close of closers) {
      await term(page, id).click();
      await expect(peek(page)).toHaveAttribute('data-glossary-peek', id);
      await expect(peek(page).locator('> div')).toBeInViewport({ ratio: 0.99 });
      await close();
      await expect(peek(page)).toHaveCount(0);
      await expect(term(page, id)).toBeFocused();
      await expect(button(page, t.lesson.start)).toBeVisible();
    }
  expect(problems).toEqual([]);
});

test('soltar fuera un texto seleccionado no cierra ni el globo ni la ficha', async ({ page }) => {
  const jericho = entryOf(edition, 'jerico');
  await openWith(page, edition);
  await openSamaritan(page, edition);
  const dragOut = async (text: string) => {
    const box = (await page.getByText(text, { exact: true }).last().boundingBox())!;
    await page.mouse.move(box.x + 20, box.y + 8);
    await page.mouse.down();
    await page.mouse.move(2, 2, { steps: 4 });
    await page.mouse.up();
  };
  await term(page, 'jerico').click();
  await dragOut(jericho.shortDef);
  await expect(peek(page)).toBeVisible();
  await button(page, t.glossary.readMore).click();
  await dragOut(jericho.shortDef);
  await expect(sheet(page, jericho)).toBeVisible();
  // Tocar fuera sí la cierra.
  await page.mouse.click(2, 2);
  await expect(sheet(page, jericho)).toHaveCount(0);
  await expect(button(page, t.lesson.start)).toBeVisible();
});

test('con el teclado se abre con Enter o Espacio', async ({ page }) => {
  await openWith(page, edition);
  await openSamaritan(page, edition);
  for (const key of ['Enter', ' ']) {
    await term(page, 'jerico').press(key);
    await expect(button(page, t.glossary.readMore)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(peek(page)).toHaveCount(0);
  }
});

test('en un ejercicio no hay nada subrayado hasta la explicación, y consultarla no pierde el avance', async ({
  page,
}) => {
  const lesson = lessonOf(edition, 'u3-l1');
  const [first, second] = lesson.exercises;
  const problems = await openWith(page, edition, { inProgress: [lesson.id, 0] });
  await continueButton(page).click();
  await expect(page.getByRole('heading', { name: first.prompt })).toBeVisible();
  await expect(page.locator('[data-glossary-term]')).toHaveCount(0);
  await answer(page, first, true);
  await expect(page.locator('[data-glossary-term]')).toHaveCount(0);
  await button(page, t.lesson.check).click();
  await expect(page.getByText(first.explanation)).toBeVisible();

  await term(page, 'jerico').click();
  await button(page, t.glossary.readMore).click();
  await expect(sheet(page, entryOf(edition, 'jerico'))).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet(page, entryOf(edition, 'jerico'))).toHaveCount(0);
  await expect(page.getByText(first.explanation)).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await expectGoodLayout(page, t.lesson.continue);
  await button(page, t.lesson.continue).click();
  await expect(page.getByRole('heading', { name: second.prompt })).toBeVisible();
  await expect(page.locator('[data-glossary-term]')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('la lectura automática sigue sonando al consultar una palabra', async ({ page }) => {
  // Una voz del dispositivo que no termina nunca, y sin audios grabados: así siempre está sonando algo.
  await page.addInitScript(() => {
    const voice = { spoken: 0, cancelled: 0 };
    Object.assign(window, { voice });
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speak: (utterance: SpeechSynthesisUtterance) => void (utterance.text && voice.spoken++),
        cancel: () => void voice.cancelled++,
      },
    });
  });
  await page
    .context()
    .route('**/audio/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<html>' }),
    );
  await openWith(page, edition, { autoRead: true });
  await openSamaritan(page, edition);
  const voice = () => page.evaluate(() => (window as unknown as { voice: object }).voice);
  const stop = page.getByRole('button', { name: t.speech.stop, exact: true });
  await expect(stop).toBeVisible();
  await expect.poll(voice).toMatchObject({ spoken: 1 });
  const before = await voice();

  await term(page, 'jerico').click();
  await button(page, t.glossary.readMore).click();
  await page.keyboard.press('Escape');
  await expect(sheet(page, entryOf(edition, 'jerico'))).toHaveCount(0);
  await expect(stop).toBeVisible();
  expect(await voice()).toEqual(before);
});

test('con «reducir movimiento», el globo no crece al aparecer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWith(page, edition);
  await openSamaritan(page, edition);
  // Apunta cualquier escala por la que pase la tarjeta, desde el primer instante.
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    new MutationObserver(() => {
      const card = document.querySelector<HTMLElement>('[data-glossary-peek] > div');
      if (card?.style.transform.includes('scale')) seen.push(card.style.transform);
    }).observe(document.body, { subtree: true, childList: true, attributes: true });
  });
  await term(page, 'jerico').click();
  await expect(peek(page).locator('> div')).toHaveCSS('opacity', '1');
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual([]);
});

test('las 4 pestañas y el globo caben con la letra más grande', async ({ page }) => {
  await openWith(page, edition);
  await page.addStyleTag({ content: 'html { font-size: 125% }' });
  for (const id of ['learn', 'verses', 'explore', 'profile'] as const) {
    const tab = button(page, t.nav[id]);
    // El ancho del texto, que se saldría del botón sin que este cambiara de tamaño.
    const fits = await tab.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const text = range.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      return text.left >= box.left && text.right <= box.right;
    });
    expect(fits, t.nav[id]).toBe(true);
    await expect(tab).toBeInViewport({ ratio: 0.99 });
  }
  await button(page, t.nav.explore).click();
  await expectNoOverflow(page);
  await button(page, t.nav.learn).click();
  await openSamaritan(page, edition);
  await term(page, 'jerico').click();
  await expect(peek(page).locator('> div')).toBeInViewport({ ratio: 0.99 });
  await expectNoOverflow(page);
});
