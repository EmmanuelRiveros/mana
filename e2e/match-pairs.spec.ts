import { expect, test, type Locator, type Page } from '@playwright/test';
import { INITIAL_PROGRESS, MAX_HEARTS } from '../src/lib/progress';
import { MATCH_PAIRS } from './fixtures/matchPairs';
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
  openWith,
  pairTile,
  portuguese,
  spanish,
} from './helpers';

/** Otra compilación de la app, con el ejercicio de prueba al principio de la primera lección (`e2e/fixtures/`). */
test.use({ baseURL: 'http://localhost:4174' });

type Edition = typeof spanish;

const exercisesOf = (edition: Edition) => [
  MATCH_PAIRS[edition.language],
  ...edition.lessons[0].exercises.slice(1),
];

/** Abre el ejercicio de parejas, con todas las vidas y sin sonido. */
async function openPairs(page: Page, edition: Edition = spanish) {
  const problems = await openWith(page, edition);
  await chooseRoute(page, edition.routes[0], edition);
  await lessonNode(page, edition.lessons[0]).click();
  await button(page, edition.t.lesson.start).click();
  await expect(page.getByRole('heading', { name: MATCH_PAIRS[edition.language].prompt })).toBeVisible();
  return problems;
}

const status = (page: Page) => page.locator('[data-match-status]');
const tiles = (page: Page, state?: string) => page.locator(state ? `[data-tile="${state}"]` : '[data-tile]');
const hearts = (page: Page, count: number, { t } = spanish) =>
  expect(page.getByRole('dialog').getByText(t.hud.hearts(count, MAX_HEARTS))).toBeAttached();

/** Lo que hay entre el enunciado y una ficha. No cambia al desplazar la pantalla. */
async function gapAbove(page: Page, tile: Locator) {
  const heading = page.getByRole('heading', { name: MATCH_PAIRS.es.prompt });
  return Math.round((await tile.boundingBox())!.y - (await heading.boundingBox())!.y);
}

for (const edition of [spanish, english, portuguese]) {
  test(`parejas: elegir, fallar, acertar todas, leer la cita y continuar (${edition.name})`, async ({
    page,
  }) => {
    const { t } = edition;
    const exercise = MATCH_PAIRS[edition.language];
    const [first, second, ...others] = exercise.pairs;
    const problems = await openPairs(page, edition);
    const dialog = page.getByRole('dialog');
    const label = t.exercise.match.label;

    await expect(status(page)).toHaveText(t.exercise.match.help);
    await expect(button(page, t.lesson.check)).toHaveCount(0);
    await expect(tiles(page)).toHaveCount(8);
    await expectNoOverflow(page);
    for (const tile of await tiles(page).all()) {
      expect((await tile.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    }

    // Elegir, y cambiar de idea en la misma columna.
    await pairTile(page, 'left', second.left).click();
    await pairTile(page, 'left', first.left).click();
    await expect(tiles(page, 'selected')).toHaveCount(1);
    await expect(tiles(page, 'selected')).toHaveAccessibleName(label.selected(first.left));
    await expect(tiles(page, 'selected')).toHaveAttribute('aria-pressed', 'true');
    await expect(status(page)).toContainText(t.exercise.match.nowItsPair);

    // Fallar quita una vida, se ve sin depender del color y se suelta solo.
    await pairTile(page, 'right', second.right).click();
    await expect(tiles(page, 'wrong')).toHaveCount(2);
    await expect(tiles(page, 'wrong').first()).toHaveAccessibleName(label.wrong(first.left));
    await expect(tiles(page, 'wrong').first().locator('svg')).toBeVisible();
    await expect(status(page)).toHaveText(t.exercise.match.wrong);
    await hearts(page, MAX_HEARTS - 1, edition);
    await expect(tiles(page, 'idle')).toHaveCount(8);
    await expect(status(page)).toHaveText(t.exercise.match.wrong);

    // Otro fallo en el mismo ejercicio no quita otra.
    await pairTile(page, 'left', second.left).click();
    await pairTile(page, 'right', first.right).click();
    await expect(tiles(page, 'wrong')).toHaveCount(2);
    await hearts(page, MAX_HEARTS - 1, edition);

    // Acertar, empezando por cualquiera de las dos columnas.
    await pairTile(page, 'right', first.right).click({ trial: true });
    await expect(tiles(page, 'idle')).toHaveCount(8);
    await pairTile(page, 'right', first.right).click();
    await pairTile(page, 'left', first.left).click();
    await expect(tiles(page, 'matched')).toHaveCount(2);
    await expect(tiles(page, 'matched').first()).toHaveAccessibleName(label.matched(first.left, first.right));
    await expect(tiles(page, 'matched').first()).toHaveAttribute('aria-disabled', 'true');
    await expect(tiles(page, 'matched').first().locator('svg')).toBeVisible();
    await expect(status(page)).toHaveText(t.exercise.match.progress(1, 4));
    for (const pair of [second, ...others]) {
      await pairTile(page, 'left', pair.left).click();
      await pairTile(page, 'right', pair.right).click();
    }
    await expect(tiles(page, 'matched')).toHaveCount(8);

    // El banner de siempre, con su explicación, su cita y «Continuar».
    await expect(dialog.getByText(t.lesson.solved)).toBeVisible();
    await expect(dialog.getByText(exercise.explanation)).toBeVisible();
    await expectGoodLayout(page, t.lesson.continue);
    await page.locator('[data-passage-link]').click();
    const sheet = page.getByRole('dialog', { name: exercise.reference, exact: true });
    await expect(sheet.locator('[data-verse]').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await button(page, t.lesson.continue).click();
    await expect(page.getByRole('heading', { name: exercisesOf(edition)[1].prompt })).toBeVisible();
    await expect(button(page, t.lesson.check)).toBeDisabled();
    expect(problems).toEqual([]);
  });
}

test('parejas: sin fallos cuenta como acierto, y un doble toque no quita vidas', async ({ page }) => {
  const { t } = spanish;
  await openPairs(page);
  for (const { left, right } of MATCH_PAIRS.es.pairs) {
    await pairTile(page, 'left', left).dblclick();
    await expect(tiles(page, 'selected')).toHaveCount(1);
    await pairTile(page, 'right', right).dblclick();
  }
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(t.lesson.correct)).toBeVisible();
  await expect(dialog.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await hearts(page, MAX_HEARTS);
});

test('parejas: tras un fallo se repasa una vez al final, sin quitar otra vida', async ({ page }) => {
  const { t } = spanish;
  await openPairs(page);
  const dialog = page.getByRole('dialog');
  for (const [index, exercise] of exercisesOf(spanish).entries()) {
    await answer(page, exercise, index > 0);
    if (index > 0) await button(page, t.lesson.check).click();
    await button(page, t.lesson.continue).click();
  }
  await expect(dialog.getByText(t.lesson.retry, { exact: true })).toBeVisible();
  await expect(tiles(page, 'idle')).toHaveCount(8);
  await answer(page, MATCH_PAIRS.es, false);
  await hearts(page, MAX_HEARTS - 1);
  await button(page, t.lesson.continue).click();
  await expect(dialog.getByText(t.summary.firstTry(3, 4))).toBeVisible();
});

test('parejas: con teclado, letra grande y sin movimiento', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPairs(page);
  // Como quien sube el tamaño de letra del teléfono.
  await page.addStyleTag({ content: 'html { font-size: 20px }' });
  await expectNoOverflow(page);
  if (test.info().project.name === 'movil') {
    for (const tile of await tiles(page).all()) await expect(tile).toBeInViewport({ ratio: 0.99 });
  }
  const [first, second] = MATCH_PAIRS.es.pairs;
  await pairTile(page, 'left', first.left).press('Enter');
  const wrong = pairTile(page, 'right', second.right);
  await wrong.press('Space');
  await expect(tiles(page, 'wrong')).toHaveCount(2);
  const positions = new Set<number>();
  for (let sample = 0; sample < 8; sample++) positions.add((await wrong.boundingBox())!.x);
  expect(positions.size).toBe(1);

  // Al acertar, el foco sigue en la ficha.
  await pairTile(page, 'left', first.left).press('Enter');
  await pairTile(page, 'right', first.right).press('Enter');
  await expect(tiles(page, 'matched')).toHaveCount(2);
  await expect(pairTile(page, 'right', first.right)).toBeFocused();
});

test('parejas: las fichas no se mueven de sitio al elegir, fallar ni acertar', async ({ page }) => {
  await openPairs(page);
  const [first, second] = MATCH_PAIRS.es.pairs;
  const watched = pairTile(page, 'left', MATCH_PAIRS.es.pairs[3].left);
  const place = () => gapAbove(page, watched);
  const before = await place();
  await pairTile(page, 'left', first.left).click();
  expect(await place()).toBe(before);
  await pairTile(page, 'right', second.right).click();
  expect(await place()).toBe(before);
  await pairTile(page, 'left', second.left).click();
  await pairTile(page, 'right', second.right).click({ delay: 20 });
  expect(await place()).toBe(before);
});

test('parejas: salir tras un fallo y volver no deja repetirlo ni quita otra vida', async ({ page }) => {
  const { t } = spanish;
  await openWith(page, spanish, { inProgress: [spanish.lessons[0].id, 0] });
  await continueButton(page).click();
  await expect(tiles(page, 'idle')).toHaveCount(8);
  const [first, second] = MATCH_PAIRS.es.pairs;
  await pairTile(page, 'left', first.left).click();
  await pairTile(page, 'right', second.right).click();
  await hearts(page, MAX_HEARTS - 1);
  await button(page, t.exit.open).click();
  await page
    .getByRole('dialog', { name: t.exit.title })
    .getByRole('button', { name: t.exit.confirm })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // Sigue en el ejercicio de después, y las parejas quedan para el repaso.
  await continueButton(page).click();
  await expect(page.getByRole('heading', { name: exercisesOf(spanish)[1].prompt })).toBeVisible();
  await hearts(page, MAX_HEARTS - 1);
});

test('parejas: si se acaban las vidas a mitad, el aviso espera y nada se mueve', async ({ page }) => {
  const { t } = spanish;
  await page.addInitScript(
    (saved) => localStorage.setItem('mana-progress', saved),
    JSON.stringify({
      version: 3,
      state: { ...INITIAL_PROGRESS, hearts: 1, heartsUpdatedAt: Date.parse('2026-12-22T18:00:00Z') },
    }),
  );
  await openApp(page);
  await lessonNode(page, spanish.lessons[0]).click();
  await button(page, t.lesson.start).click();
  const [first, second] = MATCH_PAIRS.es.pairs;
  const notice = page.getByText(t.lesson.practiceMode);
  const last = pairTile(page, 'left', first.left);
  await last.click();
  const before = await gapAbove(page, last);
  await pairTile(page, 'right', second.right).click();
  await hearts(page, 0);
  await expect(notice).toHaveCount(0);
  await expect(tiles(page, 'idle')).toHaveCount(8);
  expect(await gapAbove(page, last)).toBe(before);
  await answer(page, MATCH_PAIRS.es, true);
  await expect(notice).toBeVisible();
});

test('parejas: con la explicación a la vista, el fondo se desplaza con el dedo desde cualquier sitio', async ({
  page,
  hasTouch,
  viewport,
}) => {
  const { t } = spanish;
  await openPairs(page, spanish);
  // Con letra grande sobra contenido en todas las pantallas.
  const fontSize = viewport!.height > 600 ? 28 : 20;
  await page.addStyleTag({ content: `html { font-size: ${fontSize}px }` });
  await answer(page, MATCH_PAIRS.es, false);
  const next = button(page, t.lesson.continue);
  await expect(next).toBeInViewport({ ratio: 0.99 });

  const scroller = page.locator('[data-scroller]');
  const scrollTo = (top: number) => scroller.evaluate((element, y) => void (element.scrollTop = y), top);
  const position = () => scroller.evaluate((element) => Math.round(element.scrollTop));
  // Las fichas tardan un momento en juntarse.
  await expect(async () => {
    await scrollTo(0);
    expect(await position()).toBe(0);
    expect(await scroller.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(60);
  }).toPass();

  const title = page.locator('[data-banner-title]');
  if (!hasTouch) {
    await title.hover();
    await page.mouse.wheel(0, 50);
    await expect.poll(position).toBeGreaterThan(30);
    return;
  }
  const client = await page.context().newCDPSession(page);
  /** Un dedo que se desliza de verdad: lo mueve el navegador, no el código de la página. */
  async function swipe(target: Locator, distance: number) {
    const box = (await target.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let moved = 1; moved <= 10; moved++) {
      const touchPoints = [{ x, y: y + (distance * moved) / 10 }];
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints });
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  for (const target of [scroller, title, next]) {
    await scrollTo(0);
    await swipe(target, -50);
    await expect.poll(position).toBeGreaterThan(20);
    const lowest = await position();
    await swipe(target, 40);
    await expect.poll(position).toBeLessThan(lowest - 10);
  }
  // Deslizar sobre «Continuar» no lo pulsa, y tocarlo sí.
  await expect(title).toHaveText(t.lesson.solved);
  await next.tap();
  await expect(title).toHaveCount(0);
});

for (const edition of [spanish, english, portuguese]) {
  for (const fontSize of [16, 20]) {
    test(`parejas: al terminar no queda ninguna tapada (${edition.name}, letra de ${fontSize} px)`, async ({
      page,
    }) => {
      const { t } = edition;
      await openPairs(page, edition);
      await page.addStyleTag({ content: `html { font-size: ${fontSize}px }` });
      await answer(page, MATCH_PAIRS[edition.language], false);
      const title = page.locator('[data-banner-title]');
      await expect(title).toHaveText(t.lesson.solved);
      await expect(tiles(page, 'matched')).toHaveCount(8);

      // En un teléfono normal se ven las 4 parejas a la vez, sin desplazar nada.
      if (test.info().project.name === 'movil') {
        for (const tile of await tiles(page).all()) await expect(tile).toBeInViewport({ ratio: 0.99 });
      }
      // En cualquier pantalla se llega a todas, y el panel no cubre ninguna.
      for (const tile of await tiles(page).all()) {
        const isUncovered = () =>
          tile.evaluate((element) =>
            // Con pantalla chica y letra grande, una ficha puede ser más alta que el hueco: se mira cada borde aparte.
            (['start', 'end'] as const).every((block) => {
              element.scrollIntoView({ block });
              const { left, right, top, bottom } = element.getBoundingClientRect();
              const y = block === 'start' ? top + 3 : bottom - 3;
              return element.contains(document.elementFromPoint((left + right) / 2, y));
            }),
          );
        await expect.poll(isUncovered, { message: 'el panel tapa una pareja' }).toBe(true);
      }
      // La palomita no pisa el texto de su ficha.
      const overlaps = await tiles(page).evaluateAll((elements) =>
        elements
          .filter((element) => {
            const range = document.createRange();
            range.selectNodeContents(element.querySelector('span')!);
            const badge = element.querySelector('svg')!.parentElement!.getBoundingClientRect();
            return [...range.getClientRects()].some(
              (line) => line.right > badge.left && line.left < badge.right && line.top + 2 < badge.bottom,
            );
          })
          .map((element) => element.textContent),
      );
      expect(overlaps).toEqual([]);

      // El título respira: ni se corta ni toca la bocina.
      const speaker = (await button(page, t.speech.explanation).boundingBox())!;
      const { right, isCut } = await title.evaluate((element) => ({
        right: element.getBoundingClientRect().right,
        isCut: element.scrollWidth > element.clientWidth,
      }));
      expect(isCut).toBe(false);
      expect(speaker.x - right).toBeGreaterThanOrEqual(12);
      // Solo se mira la lección, no la pantalla de detrás.
      const isTooWide = () =>
        page.evaluate(() =>
          [...document.querySelectorAll('dialog, dialog div')].some(
            (element) => element.scrollWidth > element.clientWidth + 1,
          ),
        );
      await expect.poll(isTooWide, { message: 'la lección se sale por los lados' }).toBe(false);
      await expect(button(page, t.lesson.continue)).toBeInViewport({ ratio: 0.99 });
    });
  }
}
