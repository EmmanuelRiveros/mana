import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Passage } from '../src/types/passage';
import {
  answer,
  button,
  chooseRoute,
  continueButton,
  english,
  expectGoodLayout,
  expectNoOverflow,
  lessonNode,
  openWith,
  portuguese,
  spanish,
} from './helpers';

const EDITIONS = [spanish, english, portuguese].map((edition) => ({
  ...edition,
  passages: JSON.parse(
    readFileSync(new URL(`../public/passages/${edition.language}.json`, import.meta.url), 'utf8'),
  ) as Passage[],
  about: JSON.parse(
    readFileSync(
      new URL(
        `../src/data/${edition.language === 'es' ? '' : `${edition.language}/`}about.json`,
        import.meta.url,
      ),
      'utf8',
    ),
  ),
}));
type Edition = (typeof EDITIONS)[number];
const [edition, , inPortuguese] = EDITIONS;
const { t } = edition;

const link = (page: Page) => page.locator('[data-passage-link]');
const sheet = (page: Page, { refLabel }: Passage) =>
  page.getByRole('dialog', { name: refLabel, exact: true });
const verses = (page: Page) => page.locator('[data-verse]');
const passageOf = ({ passages }: Edition, reference: string) =>
  passages.find(({ refLabel }) => refLabel === reference)!;

/** Abre la intro de la crucifixión, que cita un solo versículo. */
async function openIntro(page: Page, language: Edition) {
  const lesson = language.lessons.find(({ id }) => id === 'e3-l2')!;
  await chooseRoute(page, language.routes[2], language);
  await lessonNode(page, lesson).click();
  await expect(button(page, language.t.lesson.start)).toBeVisible();
  return { lesson, passage: passageOf(language, lesson.verseRef) };
}

/** Contesta bien un ejercicio de una lección a medias, hasta ver su explicación. */
async function openFeedback(
  page: Page,
  language: Edition,
  lessonId: string,
  index: number,
  autoRead = false,
) {
  const lesson = language.lessons.find(({ id }) => id === lessonId)!;
  const exercise = lesson.exercises[index];
  const problems = await openWith(page, language, { autoRead, inProgress: [lessonId, index] });
  await continueButton(page).click();
  await expect(page.getByRole('heading', { name: exercise.prompt })).toBeVisible();
  await expect(link(page)).toHaveCount(0);
  await answer(page, exercise, true, language);
  await expect(link(page)).toHaveCount(0);
  await button(page, language.t.lesson.check).click();
  await expect(page.getByText(exercise.explanation)).toBeVisible();
  return { exercise, problems, passage: passageOf(language, exercise.reference) };
}

/** Todos los versículos numerados, con su texto, la traducción y la atribución. */
async function expectPassage(page: Page, passage: Passage, { about }: Edition) {
  const panel = sheet(page, passage);
  await expect(panel.getByRole('heading', { name: passage.refLabel, exact: true })).toBeVisible();
  await expect(panel.getByText(passage.translation, { exact: true })).toBeVisible();
  await expect(verses(page)).toHaveText(passage.verses.map(({ verse, text }) => `${verse}${text}`));
  await expect(panel.locator('footer')).toContainText(about.bible.credits[0]);
  await expect(panel.locator('footer').getByRole('link', { name: about.bible.licenseName })).toHaveAttribute(
    'href',
    about.bible.licenseUrl,
  );
  await expectNoOverflow(page);
}

for (const language of EDITIONS) {
  const { t, name, bible } = language;

  test(`la cita de la intro abre su pasaje, y Escape vuelve a ella (${name})`, async ({ page }) => {
    const problems = await openWith(page, language);
    const { lesson, passage } = await openIntro(page, language);
    const cite = button(page, t.passage.open(`${lesson.verseRef} (${bible})`));
    await cite.click();
    await expectPassage(page, passage, language);
    await page.keyboard.press('Escape');
    await expect(sheet(page, passage)).toHaveCount(0);
    await expect(cite).toBeFocused();
    await expectGoodLayout(page, t.lesson.start);
    await button(page, t.lesson.start).click();
    await expect(page.getByRole('heading', { name: lesson.exercises[0].prompt })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test(`Lucas 23:33-53 se lee entero desde la explicación sin perder el avance (${name})`, async ({
    page,
  }) => {
    const { exercise, passage, problems } = await openFeedback(page, language, 'e3-l2', 3);
    expect(passage.verses).toHaveLength(21);
    const bar = page.getByRole('progressbar');
    const done = (await bar.getAttribute('aria-valuenow'))!;
    await link(page).click();
    await expectPassage(page, passage, language);
    await expect(page.locator('[data-highlighted]')).toHaveCount(passage.highlightVerses!.length);
    for (const verse of passage.highlightVerses!)
      await expect(page.locator(`[data-verse="${verse}"]`)).toHaveAttribute('data-highlighted');

    // Al llegar al final, la cabecera y el botón de cerrar siguen a la vista.
    await sheet(page, passage).locator('footer').scrollIntoViewIfNeeded();
    await expect(verses(page).last()).toBeInViewport();
    await expect(sheet(page, passage).getByRole('button', { name: t.close })).toBeInViewport({ ratio: 0.99 });

    await page.keyboard.press('Escape');
    await expect(sheet(page, passage)).toHaveCount(0);
    await expect(link(page)).toBeFocused();
    await expect(page.getByText(exercise.explanation)).toBeVisible();
    await expect(bar).toHaveAttribute('aria-valuenow', done);
    await button(page, t.lesson.continue).click();
    await expect(page.getByRole('heading', { name: t.summary.title })).toBeVisible();
    expect(problems).toEqual([]);
  });
}

test('la cita se toca con comodidad y no choca con la bocina, el glosario ni «Continuar»', async ({
  page,
}) => {
  const boxOf = async (name: string) => (await button(page, name).boundingBox())!;
  const { exercise } = await openFeedback(page, edition, 'e3-l2', 3);
  await page.clock.runFor(1000);
  await link(page).scrollIntoViewIfNeeded();
  const cite = (await link(page).boundingBox())!;
  const next = await boxOf(t.lesson.continue);
  const speaker = await boxOf(t.speech.explanation);
  expect(cite.height).toBeGreaterThanOrEqual(44);
  expect(next.y - (cite.y + cite.height)).toBeGreaterThanOrEqual(8);
  expect(cite.y).toBeGreaterThanOrEqual(speaker.y + speaker.height);
  const text = (await page.getByText(exercise.explanation).boundingBox())!;
  expect(cite.y).toBeGreaterThanOrEqual(text.y + text.height);

  await button(page, t.lesson.continue).click();
  await button(page, t.lesson.backToMap).click();
  const { lesson } = await openIntro(page, edition);
  await link(page).scrollIntoViewIfNeeded();
  const introCite = (await link(page).boundingBox())!;
  const listen = await boxOf(t.speech.verse(lesson.verseRef));
  expect(introCite.height).toBeGreaterThanOrEqual(44);
  expect(listen.x - (introCite.x + introCite.width)).toBeGreaterThanOrEqual(8);
});

test('se cierra con el botón o tocando fuera, pero no al soltar fuera un texto seleccionado', async ({
  page,
}) => {
  await openWith(page, edition);
  const { passage } = await openIntro(page, edition);
  await link(page).click();
  const box = (await verses(page).first().boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 16);
  await page.mouse.down();
  await page.mouse.move(2, 2, { steps: 4 });
  await page.mouse.up();
  await expect(sheet(page, passage)).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(sheet(page, passage)).toHaveCount(0);
  await expect(link(page)).toBeFocused();

  await link(page).press('Enter');
  await sheet(page, passage).getByRole('button', { name: t.close }).click();
  await expect(sheet(page, passage)).toHaveCount(0);
  await expect(link(page)).toBeFocused();
  await expect(button(page, t.lesson.start)).toBeVisible();
});

test('la letra empieza en 18 px, se agranda y se recuerda', async ({ page }) => {
  await openWith(page, edition);
  await openIntro(page, edition);
  await link(page).click();
  const text = page.locator('[data-passage-text]');
  const [smaller, larger] = [button(page, t.passage.smaller), button(page, t.passage.larger)];
  await expect(text).toHaveCSS('font-size', '18px');
  await expect(text).toHaveCSS('line-height', '29.7px');
  await expect(smaller).toHaveAttribute('aria-disabled', 'true');
  for (const size of ['21px', '24px', '27px']) {
    await larger.click();
    await expect(text).toHaveCSS('font-size', size);
    await expectNoOverflow(page);
  }
  await expect(larger).toHaveAttribute('aria-disabled', 'true');
  await smaller.click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mana-settings')!).state);
  expect(saved.readingSize).toBe(1.5);
  await page.keyboard.press('Escape');
  await link(page).click();
  await expect(text).toHaveCSS('font-size', '24px');
});

/** Una voz del dispositivo que no termina nunca, y sin audios grabados: así siempre está sonando algo. */
async function endlessVoice(page: Page) {
  await page.addInitScript(() => {
    const spoken: string[] = [];
    Object.assign(window, { spoken });
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speak: ({ text }: SpeechSynthesisUtterance) => void (text && spoken.push(text)),
        cancel: () => {},
      },
    });
  });
  await page
    .context()
    .route('**/audio/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<html>' }),
    );
}
const spoken = (page: Page) => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken);

test('abrir la cita calla la lectura automática de la intro, que no vuelve a empezar', async ({ page }) => {
  await endlessVoice(page);
  await openWith(page, edition, { autoRead: true });
  const { lesson, passage } = await openIntro(page, edition);
  const stop = page.getByRole('button', { name: t.speech.stop, exact: true });
  await expect(stop).toBeVisible();
  await expect.poll(() => spoken(page)).toEqual([lesson.verseText]);
  await link(page).click();
  await expect(sheet(page, passage)).toBeVisible();
  await expect(stop).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.clock.runFor(2000);
  await expect(stop).toHaveCount(0);
  expect(await spoken(page)).toEqual([lesson.verseText]);
});

test('abrir la cita justo después de comprobar cancela la explicación que iba a leerse', async ({ page }) => {
  await endlessVoice(page);
  const lesson = edition.lessons.find(({ id }) => id === 'e3-l2')!;
  const exercise = lesson.exercises[3];
  await openWith(page, edition, { autoRead: true, inProgress: [lesson.id, 3] });
  await continueButton(page).click();
  await expect.poll(() => spoken(page)).toEqual([exercise.prompt]);
  await answer(page, exercise, true);
  // Los dos toques en el mismo instante: aún no ha pasado la pausa.
  await page.evaluate(
    (check) =>
      new Promise<void>((resolve) => {
        new MutationObserver((_, observer) => {
          const cite = document.querySelector<HTMLElement>('[data-passage-link]');
          if (!cite) return;
          observer.disconnect();
          cite.click();
          resolve();
        }).observe(document.body, { subtree: true, childList: true });
        [...document.querySelectorAll('button')].find(({ textContent }) => textContent === check)!.click();
      }),
    t.lesson.check,
  );
  await expect(sheet(page, passageOf(edition, exercise.reference))).toBeVisible();
  await page.clock.runFor(2000);
  expect(await spoken(page)).toEqual([exercise.prompt]);
});

test('si no se puede descargar el pasaje lo explica, y «Reintentar» lo abre', async ({ page }) => {
  await page.context().route('**/passages/*.json', (route) => route.abort());
  await openWith(page, edition);
  const { passage } = await openIntro(page, edition);
  await link(page).click();
  await expect(sheet(page, passage).getByText(t.passage.failed)).toBeVisible();
  await expectNoOverflow(page);
  await page.context().unroute('**/passages/*.json');
  await button(page, t.passage.retry).click();
  await expectPassage(page, passage, edition);
});

test('una cita sin pasaje se ve como texto normal y la lección sigue', async ({ page }) => {
  await page.context().route('**/passages/*.json', (route) => route.fulfill({ json: [] }));
  const { exercise, problems } = await openFeedback(page, edition, 'e1-l3', 2);
  await expect(link(page)).toHaveCount(0);
  await expect(page.getByText(`${exercise.reference} (VBL)`)).toBeVisible();
  await button(page, t.lesson.continue).click();
  await expect(page.getByRole('heading', { name: exercise.prompt })).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('Mateus 5:43-44 se lee en portugués sin la nota al pie', async ({ page }) => {
  const { passage } = await openFeedback(page, inPortuguese, 'e1-l3', 2);
  await link(page).click();
  await expectPassage(page, passage, inPortuguese);
  await expect(sheet(page, passage)).not.toContainText('Comparar');
});

test('con «reducir movimiento» el panel aparece quieto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWith(page, edition);
  const { passage } = await openIntro(page, edition);
  await link(page).click();
  await expect(sheet(page, passage)).toBeVisible();
  const running = await sheet(page, passage).evaluate(
    (panel) => panel.getAnimations({ subtree: true }).length,
  );
  expect(running).toBe(0);
});
