import { expect, test, type Locator, type Page } from '@playwright/test';
import type { Exercise, ExerciseType } from '../src/types/lesson';
import {
  answer,
  button,
  expectGoodLayout,
  lessonNode,
  lessons,
  openApp,
  spanish,
  tapEvents,
} from './helpers';

const { t } = spanish;
const dialog = (page: Page) => page.getByRole('dialog');
const isTouch = () => Boolean(test.info().project.use.hasTouch);

interface Point {
  x: number;
  y: number;
}

/** `beforeDrop` puede dar otro punto donde soltar. Arrastra con el dedo de verdad en los tamaños de teléfono, y con el ratón en escritorio. */
async function drag(page: Page, from: Point, to: Point, beforeDrop?: () => Promise<Point>) {
  const steps = 12;
  const at = (step: number) => ({
    x: from.x + ((to.x - from.x) * step) / steps,
    y: from.y + ((to.y - from.y) * step) / steps,
  });
  const points = Array.from({ length: steps }, (_, index) => at(index + 1));
  if (!isTouch()) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (const { x, y } of points) {
      await page.mouse.move(x, y);
      await page.waitForTimeout(30);
    }
    const last = await beforeDrop?.();
    if (last) await page.mouse.move(last.x, last.y, { steps: 4 });
    await page.waitForTimeout(50);
    await page.mouse.up();
    return;
  }
  const client = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: Point[]) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [from]);
  for (const point of points) {
    await send('touchMove', [point]);
    await page.waitForTimeout(30);
  }
  const last = await beforeDrop?.();
  if (last) await send('touchMove', [last]);
  await page.waitForTimeout(50);
  await send('touchEnd', []);
  await client.detach();
}

/** El centro del elemento cuando ya no se mueve. */
async function center(target: Locator): Promise<Point> {
  await target.scrollIntoViewIfNeeded();
  // Si aún viaja a su sitio, se agarraría la ficha con la que se cruza.
  await expect(async () => {
    const before = await target.boundingBox();
    await target.page().waitForTimeout(100);
    expect(await target.boundingBox()).toEqual(before);
  }).toPass();
  await target.click({ trial: true });
  const { x, y, width, height } = (await target.boundingBox())!;
  return { x: x + width / 2, y: y + height / 2 };
}

/** Lleva `piece` hasta `target`. Si no se ve, la acerca al borde de arriba y espera a que la pantalla suba. */
async function dragOnto(page: Page, piece: Locator, target: Locator) {
  const from = await center(piece);
  const top = (await page.locator('[data-scroller]').boundingBox())!.y;
  const middle = async () => {
    const { x, y, width, height } = (await target.boundingBox())!;
    return { x: x + width / 2, y: y + height / 2 };
  };
  const visible = async () => (await middle()).y > top + 36;
  if (await visible()) return drag(page, from, await middle());
  await drag(page, from, { x: from.x, y: top + 5 }, async () => {
    await expect.poll(visible).toBe(true);
    return middle();
  });
}

/** Entra en la primera lección que tenga un ejercicio de ese tipo y acierta los anteriores. */
async function openExercise<T extends ExerciseType>(page: Page, type: T) {
  const lesson = lessons[0].exercises.some((exercise) => exercise.type === type) ? lessons[0] : lessons[1];
  const problems = await openApp(page);
  if (lesson === lessons[1]) {
    await lessonNode(page, lessons[0]).click();
    await passUntil(page, lessons[0].exercises);
    await button(page, t.lesson.backToMap).click();
  }
  await lessonNode(page, lesson).click();
  const index = lesson.exercises.findIndex((exercise) => exercise.type === type);
  await passUntil(page, lesson.exercises.slice(0, index));
  const exercise = lesson.exercises[index] as Extract<Exercise, { type: T }>;
  await expect(dialog(page).getByRole('heading', { name: exercise.prompt })).toBeVisible();
  return { exercise, problems };
}

async function passUntil(page: Page, exercises: Exercise[]) {
  await button(page, t.lesson.start).click();
  for (const exercise of exercises) {
    await answer(page, exercise, true);
    await button(page, t.lesson.check).click();
    await button(page, t.lesson.continue).click();
  }
}

/**
 * Lleva un suceso por su asa hasta el puesto `index`. En pantallas muy bajas la lista se desplaza sola mientras tanto y
 * se puede pasar de puesto: entonces lo arrastra otra vez, como haría una persona.
 */
async function moveEvent(page: Page, label: string, index: number) {
  const items = dialog(page).getByRole('listitem');
  const grip = items.filter({ hasText: label }).locator('[data-grip]');
  for (let tries = 0; tries < 8 && !(await items.nth(index).innerText()).includes(label); tries++) {
    const from = await center(grip);
    const target = (await items.nth(index).boundingBox())!;
    const isAbove = target.y < from.y;
    await drag(page, from, {
      x: from.x,
      y: isAbove ? Math.max(target.y + 8, 70) : target.y + target.height - 8,
    });
  }
  await expect(items.nth(index)).toContainText(label);
}

test('arrastrar: se ordenan los sucesos sin tocar ninguno', async ({ page }) => {
  const { exercise, problems } = await openExercise(page, 'timeline_order');
  const labels = exercise.correctOrderIds.map(
    (id) => exercise.events.find((event) => event.id === id)!.label,
  );
  await expect(button(page, t.lesson.check)).toBeDisabled();
  for (const [index, label] of labels.entries()) await moveEvent(page, label, index);
  await expect(dialog(page).locator('li [aria-pressed="true"]')).toHaveCount(4);
  await expectGoodLayout(page, t.lesson.check);
  await button(page, t.lesson.check).click();
  await expect(dialog(page).getByText(t.lesson.correct)).toBeVisible();
  expect(problems).toEqual([]);
});

test('tocar: seguido y sin esperar, cada toque marca la tarjeta que se veía ahí', async ({ page }) => {
  await openExercise(page, 'timeline_order');
  const cards = dialog(page).getByRole('listitem').getByRole('button');
  await cards.last().scrollIntoViewIfNeeded();
  await center(cards.last());
  // Las que se ven, de abajo arriba y con el sitio que tienen antes de empezar: así apunta quien toca rápido.
  const seen = await cards.evaluateAll((elements) =>
    elements
      .map((card) => {
        const { left, top, width, height } = card.getBoundingClientRect();
        const [x, y] = [left + width / 3, top + height / 2];
        return { x, y, text: card.textContent, visible: card.contains(document.elementFromPoint(x, y)) };
      })
      .filter(({ visible }) => visible)
      .reverse(),
  );
  expect(seen.length).toBeGreaterThanOrEqual(2);
  const client = await page.context().newCDPSession(page);
  for (const { x, y } of seen) {
    if (isTouch()) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await page.waitForTimeout(60);
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else await page.mouse.click(x, y, { delay: 60 });
    await page.waitForTimeout(90);
  }
  const chosen = dialog(page).locator('li [aria-pressed="true"]');
  await expect(chosen).toHaveCount(seen.length);
  const numbered = await chosen.allTextContents();
  expect(numbered.sort()).toEqual(seen.map(({ text }, index) => `${index + 1}${text}`));
});

test('arrastrar: corrige «¡Casi lo tienes!», y soltar en el mismo sitio no cambia nada', async ({ page }) => {
  const { exercise } = await openExercise(page, 'timeline_order');
  const [first, second, third, fourth] = exercise.correctOrderIds;
  await tapEvents(page, exercise, [first, second, fourth, third]);
  await button(page, t.lesson.check).click();
  const banner = page.locator('[data-verdict="almost"]');
  await expect(banner).toBeVisible();

  // Soltarla donde estaba no cambia nada, ni cuenta como un toque.
  const flagged = page.locator('[data-flagged]').first();
  const start = await center(flagged.locator('[data-grip]'));
  await drag(page, start, { x: start.x - 40, y: start.y });
  await expect(banner).toBeVisible();
  await expect(dialog(page).locator('li [aria-pressed="true"]')).toHaveCount(4);

  await moveEvent(page, exercise.events.find((event) => event.id === third)!.label, 2);
  await expect(banner).toHaveCount(0);
  await expect(page.locator('[data-flagged]')).toHaveCount(0);
  await button(page, t.lesson.check).click();
  await expect(dialog(page).getByText(t.lesson.correct)).toBeVisible();
});

test('arrastrar: deslizar sobre las tarjetas mueve la pantalla si no caben, y si caben las arrastra', async ({
  page,
}) => {
  test.skip(!isTouch(), 'solo con el dedo');
  await openExercise(page, 'timeline_order');
  const items = dialog(page).getByRole('listitem');
  const scroller = page.locator('[data-scroller]');
  const scrollTop = () => scroller.evaluate((element) => element.scrollTop);
  const fits = await scroller.evaluate((element) => element.scrollHeight <= element.clientHeight);
  const before = await items.allInnerTexts();
  const from = await center(items.nth(1).getByRole('button'));
  const start = await scrollTop();
  // Hacia donde aún quede pantalla: al buscar la tarjeta puede haberse desplazado ya hasta el final.
  await drag(page, from, { x: from.x, y: from.y + (start > 0 ? 90 : -90) });
  if (fits) {
    await expect.poll(() => items.allInnerTexts()).not.toEqual(before);
    await expect(dialog(page).locator('li [aria-pressed="true"]')).toHaveCount(4);
  } else {
    await expect.poll(scrollTop).not.toBe(start);
    expect(await items.allInnerTexts()).toEqual(before);
  }
});

test('arrastrar: las palabras van al hueco que se elija, se cambian y vuelven al banco', async ({ page }) => {
  const { exercise, problems } = await openExercise(page, 'word_order');
  const { correctOrder, prefilledIndexes = [] } = exercise;
  const blanks = correctOrder.map((_, index) => index).filter((index) => !prefilledIndexes.includes(index));
  const blank = (index: number) => page.locator(`[data-blank="${blanks[index]}"]`);
  const words = blanks.map((index) => correctOrder[index]);
  const inBank = (word: string) => dialog(page).getByRole('button', { name: word, exact: true });
  // Directo al segundo hueco, sin pasar por el primero, que era el siguiente.
  await dragOnto(page, inBank(words[0]), blank(1));
  await expect(blank(1)).toHaveText(words[0]);
  await expect(blank(0)).toHaveText(t.exercise.blank);
  await dragOnto(page, inBank(words[1]), blank(0));
  await expect(blank(0)).toHaveText(words[1]);

  // Se cambian el sitio.
  await dragOnto(page, blank(0).getByRole('button'), blank(1));
  await expect(blank(0)).toHaveText(words[0]);
  await expect(blank(1)).toHaveText(words[1]);

  // Fuera de la frase vuelve al banco.
  const from = await center(blank(0).getByRole('button'));
  const sentence = (await blank(1).locator('..').boundingBox())!;
  await drag(page, from, { x: from.x, y: sentence.y + sentence.height + 45 });
  await expect(blank(0)).toHaveText(t.exercise.blank);
  await expect(inBank(words[0])).toBeVisible();

  for (const [index, word] of words.entries())
    if (index !== 1) await dragOnto(page, inBank(word), blank(index));
  await expectGoodLayout(page, t.lesson.check);
  await button(page, t.lesson.check).click();
  await expect(dialog(page).getByText(t.lesson.correct)).toBeVisible();
  expect(problems).toEqual([]);
});

test('arrastrar: una opción se suelta en el hueco de la frase', async ({ page }) => {
  const { exercise, problems } = await openExercise(page, 'fill_blank');
  const option = dialog(page).getByRole('button', { name: exercise.correctAnswer, exact: true });
  const blank = page.locator('[data-blank]');
  await dragOnto(page, option.locator('[data-grip]'), blank);
  await expect(blank).toContainText(exercise.correctAnswer);
  await expect(option).toHaveAttribute('aria-pressed', 'true');
  await expectGoodLayout(page, t.lesson.check);
  await button(page, t.lesson.check).click();
  await expect(dialog(page).getByText(t.lesson.correct)).toBeVisible();
  expect(problems).toEqual([]);
});
