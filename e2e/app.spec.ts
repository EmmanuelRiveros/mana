import { expect, test, type Page } from '@playwright/test';
import { pickHeartPractice } from '../src/lib/heartPractice';
import { INITIAL_PROGRESS, MAX_HEARTS } from '../src/lib/progress';
import {
  answer,
  button,
  chooseRoute,
  dailyVerses,
  english,
  exodusLessons,
  expectGoodLayout,
  expectNoOverflow,
  lessonNode,
  lessons,
  openApp,
  play,
  portuguese,
  routePicker,
  skipGuide,
  spanish,
  stat,
  tapEvents,
  verseCard,
} from './helpers';

const all = (value: boolean, count: number) => Array<boolean>(count).fill(value);

for (const route of spanish.routes) {
  test(`la ruta completa se juega acertando todo y se guarda al recargar (${route.id})`, async ({ page }) => {
    // Son hasta 36 ejercicios, y en cada uno la prueba espera a que los botones dejen de rebotar.
    test.slow();
    const lessons = spanish.lessonsOf(route);
    const problems = await openApp(page);
    await chooseRoute(page, route);
    await expectNoOverflow(page);
    if (lessons.length > 1) await expect(lessonNode(page, lessons[1])).toBeDisabled();
    for (const lesson of lessons) {
      await lessonNode(page, lesson).click();
      await play(page, lesson.exercises, all(true, lesson.exercises.length));
      await expect(page.getByRole('dialog').getByText(`+${lesson.xpReward}`)).toBeVisible();
      await expect(page.getByRole('dialog').getByText('100 %')).toBeVisible();
      await expect(page.locator('[data-confetti]')).toBeVisible();
      await button(page, spanish.t.lesson.backToMap).click();
    }
    await page.reload();
    const xp = lessons.reduce((sum, lesson) => sum + lesson.xpReward, 0);
    await stat(page, `Experiencia: ${xp} XP`);
    await stat(page, 'Racha: 1 día');
    await stat(page, 'Vidas: 10 de 10');
    await expect(page.getByText('Completada', { exact: true })).toHaveCount(lessons.length);
    expect(problems).toEqual([]);
  });
}

test('el panel de rutas marca la abierta y se cierra sin cambiarla', async ({ page }) => {
  const [genesis, exodus] = spanish.routes;
  const problems = await openApp(page);
  const dialog = page.getByRole('dialog', { name: spanish.t.map.routes });
  const option = (name: string) => dialog.getByRole('button', { name });

  await routePicker(page).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(spanish.routes.length);
  await expect(option(genesis.title)).toHaveAttribute('aria-current', 'true');
  await expect(option(genesis.title)).toBeFocused();
  await expect(option(exodus.title)).not.toHaveAttribute('aria-current');
  await expectNoOverflow(page);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(routePicker(page)).toBeFocused();
  await expect(routePicker(page)).toContainText(genesis.title);

  // Con el teclado se elige igual, y el foco vuelve al título del mapa.
  await page.keyboard.press('Enter');
  await option(exodus.title).press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(routePicker(page)).toBeFocused();
  await expect(routePicker(page)).toContainText(exodus.title);
  expect(problems).toEqual([]);
});

test('cada ruta empieza abierta, y se recuerda la elegida', async ({ page }) => {
  const [genesis, exodus] = spanish.routes;
  const problems = await openApp(page);
  await expect(routePicker(page)).toContainText(genesis.title);
  await expect(lessonNode(page, lessons[0])).toBeEnabled();
  await expect(lessonNode(page, exodusLessons[0])).toHaveCount(0);

  await chooseRoute(page, exodus);
  await expect(lessonNode(page, exodusLessons[0])).toBeEnabled();
  await expect(lessonNode(page, exodusLessons[1])).toBeDisabled();
  await expect(lessonNode(page, lessons[0])).toHaveCount(0);
  await expectNoOverflow(page);
  await page.reload();
  await expect(routePicker(page)).toContainText(exodus.title);

  // Completar una lección aquí no toca la otra ruta.
  await lessonNode(page, exodusLessons[0]).click();
  await play(page, exodusLessons[0].exercises, all(true, 4));
  await button(page, spanish.t.lesson.backToMap).click();
  await expect(lessonNode(page, exodusLessons[1])).toBeEnabled();
  await expect(routePicker(page)).toContainText(`1 de ${exodusLessons.length} lecciones`);
  await chooseRoute(page, genesis);
  await expect(routePicker(page)).toContainText(`0 de ${spanish.lessonsOf(genesis).length} lecciones`);
  await expect(lessonNode(page, lessons[1])).toBeDisabled();
  expect(problems).toEqual([]);
});

test('sin vidas se termina la lección en curso, pero una nueva espera a la próxima vida', async ({
  page,
}) => {
  await page.addInitScript(
    (saved) => localStorage.setItem('mana-progress', saved),
    JSON.stringify({
      version: 3,
      state: { ...INITIAL_PROGRESS, hearts: 5, heartsUpdatedAt: Date.parse('2026-12-22T18:00:00Z') },
    }),
  );
  const problems = await openApp(page);
  await lessonNode(page, lessons[0]).click();
  await play(page, lessons[0].exercises, all(false, 4));
  await button(page, spanish.t.lesson.backToMap).click();
  await lessonNode(page, lessons[1]).click();
  // Queda 1 vida: se agota en el primer ejercicio y los demás se pueden contestar igual.
  await play(page, lessons[1].exercises, all(false, 4));
  await expect(page.getByRole('dialog').getByText(`+${lessons[1].xpReward}`)).toBeVisible();
  await button(page, spanish.t.lesson.backToMap).click();
  await stat(page, /^Vidas: 0 de 10/);

  await lessonNode(page, lessons[2]).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Te quedaste sin vidas' })).toBeVisible();
  await expect(dialog.getByText(/^(30:00|29:\d\d)$/)).toBeVisible();
  await expect(button(page, 'Entendido')).toBeInViewport({ ratio: 0.99 });
  await button(page, 'Entendido').click();

  // Repasar sí se puede.
  await lessonNode(page, lessons[0]).click();
  await play(page, lessons[0].exercises, all(true, 4));
  await expect(page.getByRole('dialog').getByText('+0')).toBeVisible();
  await button(page, spanish.t.lesson.backToMap).click();

  // Al recuperar la vida con el aviso abierto, se empieza desde ahí.
  await verseCard(page).click();
  await expect(page.getByRole('heading', { name: 'Te quedaste sin vidas' })).toBeVisible();
  await page.clock.runFor(30 * 60 * 1000);
  await expect(page.getByRole('heading', { name: '¡Ya tienes una vida!' })).toBeVisible();
  await button(page, 'Empezar').last().click();
  await expect(button(page, 'Comenzar práctica')).toBeVisible();
  expect(problems).toEqual([]);
});

test('lo fallado se repasa una vez, sin quitar otra vida ni cambiar la precisión', async ({ page }) => {
  await openApp(page);
  await lessonNode(page, lessons[0]).click();
  await play(page, lessons[0].exercises, [true, false, true, false], false);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('50 %')).toBeVisible();
  await expect(dialog.getByText('2 de 4 a la primera')).toBeVisible();
  await expect(dialog.getByText(`+${lessons[0].xpReward}`)).toBeVisible();
  await button(page, spanish.t.lesson.backToMap).click();
  await stat(page, /^Vidas: 8 de 10/);
});

test('ordenar sucesos: al fallar se distingue la solución del error', async ({ page }) => {
  await openApp(page);
  await lessonNode(page, lessons[0]).click();
  await button(page, 'Comenzar práctica').click();
  for (const exercise of lessons[0].exercises) {
    await answer(page, exercise, exercise.type !== 'timeline_order');
    await button(page, 'Comprobar').click();
    if (exercise.type === 'timeline_order') break;
    await button(page, 'Continuar').click();
  }
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Orden correcto:' })).toBeInViewport();
  await expect(dialog.getByRole('listitem')).toHaveCount(4);
  await expect(dialog.getByText(/^Lo pusiste en el puesto \d$/)).toHaveCount(4);
});

/** Contraste entre el texto y el fondo de un elemento, según las WCAG. */
function contrast(element: Element): number {
  const luminance = (color: string) => {
    const context = document.createElement('canvas').getContext('2d')!;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((value) => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const { color, backgroundColor } = getComputedStyle(element);
  const [dark, light] = [luminance(color), luminance(backgroundColor)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

/** Cuánto color tiene, de 0 (gris) a 1. */
function saturation(color: string): number {
  const context = document.createElement('canvas').getContext('2d')!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
}

for (const edition of [spanish, english, portuguese]) {
  const { t } = edition;
  const lesson = edition.lessons[0];
  const exercise = lesson.exercises.find((candidate) => candidate.type === 'timeline_order')!;
  const [first, second, third, fourth] = exercise.correctOrderIds;

  /** Acierta todo hasta el ejercicio de ordenar, que es el último, y lo comprueba en el orden de `ids`. */
  async function checkOrder(page: Page, ids: string[]) {
    await page.addInitScript(
      (saved) => localStorage.setItem('mana-settings', saved),
      JSON.stringify({ version: 2, state: { language: edition.language, soundOn: true } }),
    );
    const problems = await openApp(page);
    await lessonNode(page, lesson).click();
    await button(page, t.lesson.start).click();
    for (const other of lesson.exercises.slice(0, -1)) {
      await answer(page, other, true, edition);
      await button(page, t.lesson.check).click();
      await button(page, t.lesson.continue).click();
    }
    await tapEvents(page, exercise, ids);
    await button(page, t.lesson.check).click();
    return problems;
  }
  const checkSwapped = (page: Page) => checkOrder(page, [first, second, fourth, third]);

  const banner = (page: Page) => page.locator('[data-verdict="almost"]');
  const flagged = (page: Page) => page.locator('[data-flagged]');
  const labelOf = (id: string) => exercise.events.find((event) => event.id === id)!.label;
  const cards = (page: Page) => page.getByRole('dialog').getByRole('listitem').getByRole('button');
  /** Solo destacan las tarjetas de `ids`, con su etiqueta, y la primera se ve sin desplazar nada a mano. */
  async function expectFlagged(page: Page, kind: 'swap' | 'move_one', ids: string[], order: string[]) {
    await expect(flagged(page)).toHaveCount(ids.length);
    for (const [index, id] of ids.entries()) {
      const card = flagged(page).nth(index);
      await expect(card).toHaveAttribute('data-flagged', kind);
      await expect(card).toHaveAccessibleName(t.exercise.flagLabel[kind](order.indexOf(id) + 1, labelOf(id)));
      const tag = card.locator('[data-flag-tag]');
      await expect(tag).toHaveText(t.exercise.flag[kind]);
      await expect(tag.locator('svg')).toBeVisible();
      expect(await tag.evaluate(contrast)).toBeGreaterThanOrEqual(4.5);
      expect(await card.evaluate(contrast)).toBeGreaterThanOrEqual(4.5);
      await expect(card).toHaveCSS('border-left-width', '8px');
    }
    await expect(flagged(page).first()).toBeInViewport({ ratio: 0.99 });

    // Las demás quedan blancas y con borde gris, aunque estén elegidas: nada en ellas tiene color.
    const others = cards(page).and(page.locator(':not([data-flagged])'));
    await expect(others).toHaveCount(4 - ids.length);
    for (const card of await others.all()) {
      await expect(card).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      await expect(card.locator('[data-flag-tag]')).toHaveCount(0);
      const colors = await card.evaluate((element) => {
        const number = element.querySelector('span')!;
        return [getComputedStyle(element).borderColor, getComputedStyle(number).backgroundColor];
      });
      for (const color of colors) expect(await page.evaluate(saturation, color)).toBeLessThan(0.1);
    }
  }
  /** Con el aviso abierto, la última tarjeta se puede ver entera y nada la cubre. */
  async function expectLastCardReachable(page: Page) {
    const item = page.getByRole('dialog').getByRole('listitem').last();
    const last = item.getByRole('button');
    await item.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 0.99 });
    const isUncovered = () =>
      last.evaluate((card) => {
        const { left, right, top, bottom } = card.getBoundingClientRect();
        return [top + 4, bottom - 4].every((y) =>
          card.contains(document.elementFromPoint((left + right) / 2, y)),
        );
      });
    await expect.poll(isUncovered, { message: 'el aviso tapa la última tarjeta' }).toBe(true);
  }
  const hearts = (page: Page, count: number) =>
    expect(page.getByRole('dialog').getByText(t.hud.hearts(count, MAX_HEARTS))).toBeAttached();

  test(`casi: avisa sin quitar vida y al corregir cuenta como acierto (${edition.name})`, async ({
    page,
  }) => {
    const problems = await checkSwapped(page);
    const dialog = page.getByRole('dialog');
    await expect(banner(page)).toContainText(t.lesson.almost);
    await expect(banner(page)).toContainText(t.lesson.almostSwap(2, 4));
    await expect(page.locator('[aria-live="polite"]').filter({ has: banner(page) })).toBeAttached();
    await expect(banner(page).getByRole('button')).toHaveCount(0);
    expect(await banner(page).evaluate((element) => element.contains(document.activeElement))).toBe(false);
    await expect(banner(page).locator('[data-mood="encourage"]')).toBeAttached();
    await expect(dialog.getByText(exercise.explanation)).toHaveCount(0);
    await expect(dialog.getByText(t.exercise.correctOrder)).toHaveCount(0);
    await hearts(page, MAX_HEARTS);
    await expectGoodLayout(page, t.lesson.check);
    await expectFlagged(page, 'swap', [fourth, third], [first, second, fourth, third]);
    await expectLastCardReachable(page);

    // Se conserva el orden, y no se puede comprobar otra vez sin cambiarlo.
    await expect(dialog.locator('li [aria-pressed="true"]')).toHaveCount(4);
    await expect(button(page, t.lesson.check)).toBeDisabled();
    await button(page, t.lesson.check).click({ force: true });
    await expect(banner(page)).toBeVisible();
    await hearts(page, MAX_HEARTS);

    // Basta con tocar una tarjeta: el aviso y el resaltado se van. Volver al mismo orden sigue bloqueado.
    await tapEvents(page, exercise, [third]);
    await expect(banner(page)).toHaveCount(0);
    await expect(flagged(page)).toHaveCount(0);
    await tapEvents(page, exercise, [third]);
    await expect(dialog.locator('li [aria-pressed="true"]')).toHaveCount(4);
    await expect(button(page, t.lesson.check)).toBeDisabled();
    await expect(banner(page)).toHaveCount(0);

    await tapEvents(page, exercise, [fourth, fourth]);
    await expect(button(page, t.lesson.check)).toBeEnabled();
    await button(page, t.lesson.check).click();
    await expect(dialog.getByText(t.lesson.correct)).toBeVisible();
    await expect(dialog.getByText(exercise.explanation)).toBeVisible();
    await hearts(page, MAX_HEARTS);
    // Era el último: si hubiera ido al repaso, no saldría el resumen.
    await button(page, t.lesson.continue).click();
    await expect(dialog.getByText(t.summary.percent(100))).toBeVisible();
    await button(page, t.lesson.backToMap).click();
    await stat(page, t.hud.hearts(MAX_HEARTS, MAX_HEARTS));
    expect(problems).toEqual([]);
  });

  test(`casi: una tarjeta que desplazó a las demás también avisa (${edition.name})`, async ({ page }) => {
    const problems = await checkOrder(page, [fourth, first, second, third]);
    const dialog = page.getByRole('dialog');
    await expect(banner(page)).toContainText(t.lesson.almost);
    await expect(banner(page)).toContainText(t.lesson.almostMoveOne);
    await expect(dialog.getByText(exercise.explanation)).toHaveCount(0);
    await hearts(page, MAX_HEARTS);
    await expectGoodLayout(page, t.lesson.check);
    await expectFlagged(page, 'move_one', [fourth], [fourth, first, second, third]);
    await expectLastCardReachable(page);
    await expect(dialog.locator('li [aria-pressed="true"]')).toHaveCount(4);
    await expect(button(page, t.lesson.check)).toBeDisabled();

    // Basta con quitarla y volver a ponerla al final.
    await tapEvents(page, exercise, [fourth, fourth]);
    await button(page, t.lesson.check).click();
    await expect(dialog.getByText(t.lesson.correct)).toBeVisible();
    await hearts(page, MAX_HEARTS);
    await button(page, t.lesson.continue).click();
    await expect(dialog.getByText(t.summary.percent(100))).toBeVisible();
    expect(problems).toEqual([]);
  });

  test(`casi: volver a equivocarse es un fallo normal, y el repaso avisa de nuevo (${edition.name})`, async ({
    page,
  }) => {
    const problems = await checkSwapped(page);
    const dialog = page.getByRole('dialog');
    // Otro par cambiado: ya no hay segundo aviso.
    await tapEvents(page, exercise, [first, second, third, fourth, second, first, third, fourth]);
    await button(page, t.lesson.check).click();
    await expect(dialog.getByText(t.lesson.wrong)).toBeVisible();
    await expect(dialog.getByRole('heading', { name: t.exercise.correctOrder })).toBeVisible();
    await expect(dialog.getByText(exercise.explanation)).toBeVisible();
    await hearts(page, 9);
    await button(page, t.lesson.continue).click();

    await expect(dialog.getByText(t.lesson.retry, { exact: true })).toBeVisible();
    await tapEvents(page, exercise, [second, first, third, fourth]);
    await button(page, t.lesson.check).click();
    await expect(banner(page)).toBeVisible();
    await tapEvents(page, exercise, [third, third]);
    await button(page, t.lesson.check).click();
    await expect(dialog.getByText(t.lesson.wrong)).toBeVisible();
    await button(page, t.lesson.continue).click();
    // Se repasa una sola vez y sin quitar otra vida.
    await expect(dialog.getByText(t.summary.percent(75))).toBeVisible();
    await button(page, t.lesson.backToMap).click();
    await stat(page, new RegExp(`^${t.hud.hearts(9, MAX_HEARTS)}`));
    expect(problems).toEqual([]);
  });

  if (edition !== spanish) continue;
  test('casi: tras el aviso se sigue con el teclado, sin pasar por ningún botón', async ({ page }) => {
    await checkSwapped(page);
    await expect(banner(page)).toBeVisible();
    // El foco sigue en «Comprobar», y volver a pulsarlo no hace nada.
    await expect(button(page, t.lesson.check)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(banner(page)).toBeVisible();
    await hearts(page, MAX_HEARTS);
    // El orden es 1, 2, 4, 3: el foco vuelve atrás hasta la penúltima tarjeta, y al quitarla y ponerla queda bien.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('dialog').getByRole('listitem').nth(2).getByRole('button')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(banner(page)).toHaveCount(0);
    await page.keyboard.press('Enter');
    await button(page, t.lesson.check).click();
    await expect(page.getByRole('dialog').getByText(t.lesson.correct)).toBeVisible();
  });

  test('casi: con «reducir movimiento» el aviso no se desliza', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // Guarda todos los desplazamientos del aviso desde que aparece.
    await page.addInitScript(() => {
      const seen: string[] = ((window as unknown as { moves: string[] }).moves = []);
      const look = () => {
        const element = document.querySelector('[data-verdict="almost"]');
        if (element) seen.push(getComputedStyle(element).transform);
      };
      new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true });
    });
    await checkSwapped(page);
    await expectGoodLayout(page, t.lesson.check);
    // El resaltado queda fijo, sin parpadear.
    await expect(flagged(page)).toHaveCount(2);
    await expect(flagged(page).first()).toHaveCSS('animation-name', 'none');
    const moves = await page.evaluate(() => (window as unknown as { moves: string[] }).moves);
    expect(moves.length).toBeGreaterThan(0);
    expect([...new Set(moves)]).toEqual(['none']);
  });
}

for (const [index, day] of ['2026-12-22', '2026-12-23', '2026-12-24'].entries()) {
  test(`el versículo del día se juega y cambia de fecha (${index + 1} de 3)`, async ({ page }) => {
    const problems = await openApp(page, `${day}T18:00:00Z`);
    const text = await verseCard(page).innerText();
    const verse = dailyVerses.find((candidate) => text.includes(candidate.text))!;
    await verseCard(page).click();
    await play(page, verse.exercises, [true, false]);
    await expect(page.getByRole('dialog').getByText('+5')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('50 %')).toBeVisible();
    await button(page, spanish.t.lesson.backToMap).click();
    await expect(verseCard(page)).toContainText('Completado hoy');
    await expectNoOverflow(page);
    await page.clock.runFor(24 * 60 * 60 * 1000);
    await expect(verseCard(page)).toContainText('Practicar este versículo');
    await expect(verseCard(page)).not.toContainText(verse.text);
    expect(problems).toEqual([]);
  });
}

test('a medianoche cambia el versículo, aunque haya una práctica abierta', async ({ page }) => {
  // Las 23:58 en Hermosillo, la zona horaria de estas pruebas.
  await openApp(page, '2026-12-23T06:58:00Z');
  const text = await verseCard(page).innerText();
  const verse = dailyVerses.find((candidate) => text.includes(candidate.text))!;
  await verseCard(page).click();
  await page.clock.setSystemTime('2026-12-23T07:03:00Z');
  await play(page, verse.exercises, all(true, 2));
  await button(page, spanish.t.lesson.backToMap).click();
  await page.clock.runFor(30_000);
  await stat(page, 'Experiencia: 5 XP');
  await expect(verseCard(page)).not.toContainText(verse.text);
  await expect(verseCard(page)).toContainText('Practicar este versículo');
});

test('los sonidos suenan al acertar, al fallar y al terminar, y se pueden silenciar', async ({ page }) => {
  await page.addInitScript(() => {
    const counter = window as unknown as { notes: number };
    counter.notes = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      counter.notes++;
      start.call(this, when);
    };
  });
  const notes = () => page.evaluate(() => (window as unknown as { notes: number }).notes);
  // Sin el reloj simulado: al recargar, retrasaría las animaciones.
  await skipGuide(page);
  await page.goto('/');
  await lessonNode(page, lessons[0]).click();
  // 3 aciertos, 1 fallo y su repaso, a 2 notas cada uno, y 4 notas de la fanfarria.
  await play(page, lessons[0].exercises, [true, false, true, true]);
  expect(await notes()).toBe(14);
  await button(page, spanish.t.lesson.backToMap).click();

  await button(page, 'Perfil').click();
  await page.getByRole('switch', { name: 'Sonidos' }).click();
  await expect(page.getByRole('switch', { name: 'Sonidos' })).not.toBeChecked();
  await page.reload();
  await lessonNode(page, lessons[0]).click();
  await play(page, lessons[0].exercises, all(true, 4));
  expect(await notes()).toBe(0);
});

test('con «reducir movimiento» la lección se juega igual', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = await openApp(page);
  await lessonNode(page, lessons[0]).click();
  await play(page, lessons[0].exercises, [true, false, true, false]);
  await expect(page.locator('[data-confetti]')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('salir a mitad pide confirmación', async ({ page }) => {
  await openApp(page);
  await lessonNode(page, lessons[0]).click();
  await button(page, 'Comenzar práctica').click();
  await button(page, 'Salir').click();
  await button(page, 'Seguir practicando').click();
  await expect(button(page, 'Comprobar')).toBeVisible();
  await button(page, 'Salir').click();
  await button(page, 'Salir').last().click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Completada', { exact: true })).toHaveCount(0);
});

test('«Acerca de» muestra los créditos y la licencia de la VBL', async ({ page }) => {
  await openApp(page);
  await button(page, 'Acerca de').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('© 2022 Jonathan Gallagher')).toBeVisible();
  await expect(dialog.getByRole('link', { name: /CC BY-SA 4.0/ })).toHaveAttribute('href', /by-sa\/4\.0/);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

/** Progreso con las dos primeras lecciones del Éxodo, como lo guardaba la primera versión, que no tenía rutas. */
const OLD_PROGRESS = {
  version: 1,
  state: {
    xp: 25,
    streak: 3,
    lastStudyDate: '2026-12-21',
    hearts: 5,
    heartsUpdatedAt: 0,
    completedLessonIds: exodusLessons.slice(0, 2).map((lesson) => lesson.id),
    lastDailyVerseDate: '2026-12-21',
  },
};

async function openWithProgress(page: Page) {
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('mana-progress')) localStorage.setItem('mana-progress', saved);
  }, JSON.stringify(OLD_PROGRESS));
  return openApp(page);
}

test('los versículos aparecen al completar lecciones y el versículo del día', async ({ page }) => {
  const problems = await openApp(page);
  await button(page, 'Versículos').click();
  await expect(page.getByText('Aquí se guardarán tus versículos')).toBeVisible();
  await button(page, 'Ir a Aprender').click();
  await lessonNode(page, lessons[0]).click();
  await play(page, lessons[0].exercises, all(true, 4));
  await button(page, spanish.t.lesson.backToMap).click();
  const text = await verseCard(page).innerText();
  const verse = dailyVerses.find((candidate) => text.includes(candidate.text))!;
  await verseCard(page).click();
  await play(page, verse.exercises, all(true, 2));
  await button(page, spanish.t.lesson.backToMap).click();
  await button(page, 'Versículos').click();
  await expect(page.getByRole('figure')).toHaveCount(2);
  await expect(page.getByText(lessons[0].verseText)).toBeVisible();
  await expect(page.getByText(verse.text)).toBeVisible();
  await expectNoOverflow(page);
  expect(problems).toEqual([]);
});

test('el progreso anterior se conserva y el perfil se edita y se guarda', async ({ page }) => {
  const problems = await openWithProgress(page);
  await stat(page, 'Experiencia: 25 XP');
  // Sin haber elegido ruta, se abre la que ya se estaba jugando.
  await expect(routePicker(page)).toContainText(spanish.routes[1].title);
  await expect(page.getByText('Completada', { exact: true })).toHaveCount(2);
  await expect(lessonNode(page, exodusLessons[2])).toBeEnabled();
  await expect(lessonNode(page, exodusLessons[3])).toBeDisabled();
  await button(page, 'Perfil').click();
  await expect(page.getByText(`2 de ${lessons.length}`, { exact: true })).toBeVisible();
  await expect(page.getByText('3 días', { exact: true })).toHaveCount(2);
  await expect(page.getByText('Conseguido', { exact: true })).toHaveCount(2);

  await button(page, 'Editar perfil').click();
  await page.getByLabel('Nombre').fill('  Noemí de los Ángeles  ');
  await page.locator('label', { hasText: 'Pez' }).click();
  await button(page, 'Guardar').scrollIntoViewIfNeeded();
  await expectGoodLayout(page, 'Guardar');
  await button(page, 'Guardar').click();
  await expect(page.getByText('Noemí de los Ángeles', { exact: true })).toBeVisible();
  await expectNoOverflow(page);
  await page.reload();
  await button(page, 'Perfil').click();
  await expect(page.getByText('Noemí de los Ángeles', { exact: true })).toBeVisible();
  await button(page, 'Editar perfil').click();
  await expect(page.getByRole('radio', { name: 'Pez' })).toBeChecked();
  expect(problems).toEqual([]);
});

test('reiniciar pide confirmación y borra el progreso, pero no el nombre', async ({ page }) => {
  await openWithProgress(page);
  await button(page, 'Perfil').click();
  await button(page, 'Editar perfil').click();
  await page.getByLabel('Nombre').fill('Rut');
  await page.keyboard.press('Enter');
  await button(page, 'Reiniciar progreso').click();
  await button(page, 'Conservar mi progreso').click();
  await expect(page.getByText('25', { exact: true })).toBeVisible();
  await button(page, 'Reiniciar progreso').click();
  await button(page, 'Reiniciar').scrollIntoViewIfNeeded();
  await expectGoodLayout(page, 'Reiniciar');
  await button(page, 'Reiniciar').click();
  await stat(page, 'Experiencia: 0 XP');
  await expect(lessonNode(page, lessons[1])).toBeDisabled();
  await page.reload();
  await button(page, 'Perfil').click();
  await expect(page.getByText('Rut', { exact: true })).toBeVisible();
  await expect(page.getByText('0 días', { exact: true })).toHaveCount(2);
  await expect(page.getByText('Conseguido', { exact: true })).toHaveCount(0);
});

/** Cambia el idioma desde Perfil, como lo haría una persona. */
async function chooseLanguage(page: Page, { name, t } = english) {
  await button(page, 'Perfil').click();
  await page.locator('label', { hasText: name }).click();
  await expect(page.getByRole('heading', { name: t.settings.title })).toBeVisible();
}

/** Lo que delata un texto sin traducir. En portugués hay tildes, así que se buscan palabras y signos que no tiene. */
const SPANISH_TRACES = {
  en: /[áéíóúñ¿¡«»]|VBL/i,
  pt: /[ñ¿¡«»]|(?<![\p{L}-])(VBL|BSB|el|del|un|una|y|con|pero|vida en|lección)(?![\p{L}])/iu,
};

for (const { edition, route, traces } of [
  ...english.routes.map((route) => ({ edition: english, route, traces: SPANISH_TRACES.en })),
  ...portuguese.routes.map((route) => ({ edition: portuguese, route, traces: SPANISH_TRACES.pt })),
]) {
  test(`en «${edition.language}» se juega la ruta completa y no queda nada en español (${route.id})`, async ({
    page,
  }) => {
    // Son hasta 36 ejercicios, y en cada uno la prueba espera a que los botones dejen de rebotar.
    test.slow();
    const { t } = edition;
    const lessons = edition.lessonsOf(route);
    const problems = await openApp(page);
    const expectTranslated = async () => {
      await expectNoOverflow(page);
      // Los únicos caracteres españoles permitidos son el nombre de la app y el del idioma.
      const text = (await page.locator('body').innerText()).replace(/Maná|Español/g, '');
      expect(text).not.toMatch(traces);
    };
    await chooseLanguage(page, edition);
    await expect(page.locator('html')).toHaveAttribute('lang', edition.language);
    await expectTranslated();
    await button(page, t.nav.verses).click();
    await expect(page.getByText(t.verses.emptyTitle)).toBeVisible();
    await expectTranslated();
    await button(page, t.nav.learn).click();
    await chooseRoute(page, route, edition);
    await expectTranslated();
    for (const [index, lesson] of lessons.entries()) {
      await lessonNode(page, lessons[index]).click();
      await expect(page.getByText(lesson.verseText)).toBeVisible();
      await expectTranslated();
      await play(page, lesson.exercises, [index % 3 !== 0, ...all(true, 3)], true, edition);
      await expectTranslated();
      await button(page, t.lesson.backToMap).click();
    }
    await button(page, t.nav.verses).click();
    await expect(page.getByRole('figure')).toHaveCount(lessons.length);
    await expectTranslated();
    await button(page, t.nav.profile).click();
    await expectTranslated();
    expect(problems).toEqual([]);
  });
}

test('cambiar de idioma conserva el progreso y el versículo del día', async ({ page }) => {
  await openWithProgress(page);
  const spanishText = await verseCard(page).innerText();
  const index = dailyVerses.findIndex((candidate) => spanishText.includes(candidate.text));
  await chooseLanguage(page);
  await page.reload();
  await stat(page, 'Experience: 25 XP');
  await expect(page.getByText('Completed', { exact: true })).toHaveCount(2);
  await expect(verseCard(page)).toContainText(`${english.dailyVerses[index].reference} (BSB)`);
  await verseCard(page).click();
  await play(page, english.dailyVerses[index].exercises, all(true, 2), true, english);
  await button(page, english.t.lesson.backToMap).click();
  await button(page, 'Profile').click();
  await page.locator('label', { hasText: 'Español' }).click();
  await button(page, 'Aprender').click();
  await stat(page, 'Experiencia: 30 XP');
  await expect(verseCard(page)).toContainText('Completado hoy');
  await button(page, 'Versículos').click();
  await expect(page.getByText(dailyVerses[index].text)).toBeVisible();
});

test('en inglés, «About» muestra los créditos de la BSB', async ({ page }) => {
  await openApp(page);
  await chooseLanguage(page);
  await button(page, 'About').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(/^The Holy Bible, Berean Standard Bible, BSB/)).toBeVisible();
  await expect(dialog.getByRole('link', { name: /^Public domain/ })).toHaveAttribute('href', /berean\.bible/);
  await expect(dialog).not.toContainText('VBL');
  await expectNoOverflow(page);
});

test('en portugués, «Sobre o app» muestra los créditos y la licencia de la BLIVRE', async ({ page }) => {
  await openApp(page);
  await chooseLanguage(page, portuguese);
  await button(page, portuguese.t.settings.about).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(/Diego Santos, Mario Sérgio e Marco Teles/)).toBeVisible();
  await expect(dialog.getByText(/Josué 6:20.*“Logo o povo subiu”/)).toBeVisible();
  await expect(dialog.getByRole('link', { name: /CC BY 3.0 BR/ })).toHaveAttribute('href', /by\/3\.0\/br/);
  await expect(dialog).not.toContainText('VBL');
  await expectNoOverflow(page);
});

test.describe('con el dispositivo en portugués', () => {
  test.use({ locale: 'pt-BR' });

  test('la app empieza en portugués y conserva el progreso', async ({ page }) => {
    await openWithProgress(page);
    await stat(page, 'Experiência: 25 XP');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt');
  });

  test('se respeta el idioma ya elegido', async ({ page }) => {
    await openApp(page);
    await button(page, portuguese.t.nav.profile).click();
    await page.locator('label', { hasText: spanish.name }).click();
    await page.reload();
    await expect(button(page, spanish.t.nav.learn)).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });
});

/** Guarda un progreso y hace que la práctica al azar sea siempre la misma. Devuelve sus ejercicios. */
async function prepareHeartPractice(
  page: Page,
  hearts: number,
  completedLessonIds: string[],
  edition = spanish,
) {
  const state = { ...OLD_PROGRESS.state, hearts, completedLessonIds, completedVerseIds: [], bestStreak: 3 };
  await page.addInitScript(
    ([progress, settings]) => {
      Math.random = () => 0.5;
      if (localStorage.getItem('mana-progress')) return;
      localStorage.setItem('mana-progress', progress);
      localStorage.setItem('mana-settings', settings);
    },
    [
      JSON.stringify({
        version: 3,
        state: { ...state, heartsUpdatedAt: Date.parse('2026-12-22T17:50:00Z') },
      }),
      JSON.stringify({ version: 2, state: { language: edition.language, soundOn: true } }),
    ],
  );
  return pickHeartPractice(edition.units, edition.dailyVerses, state, edition.lessons[0], () => 0.5);
}

for (const [name, edition] of Object.entries({ español: spanish, inglés: english, portugués: portuguese })) {
  const { t, lessons } = edition;

  test(`sin vidas, la práctica de recuperación deja empezar la lección (${name})`, async ({ page }) => {
    const done = lessons.slice(0, 2).map((lesson) => lesson.id);
    const exercises = await prepareHeartPractice(page, 0, done, edition);
    const problems = await openApp(page);
    const dialog = page.getByRole('dialog');
    await lessonNode(page, lessons[2]).click();
    await expect(dialog.getByRole('heading', { name: t.noHearts.title })).toBeVisible();
    await expectGoodLayout(page, t.noHearts.practice);
    await button(page, t.noHearts.practice).click();
    await expect(dialog.getByText(t.heartPractice.label, { exact: true })).toBeInViewport();
    // Falla dos y no pasa nada: ni pierde vidas ni sale el aviso de «modo práctica».
    await play(page, exercises, [false, true, false], false, edition);
    await expect(dialog.getByText(t.lesson.practiceMode)).toHaveCount(0);
    await expect(dialog.getByText(t.countOf(1, MAX_HEARTS), { exact: true })).toBeVisible();
    await expect(dialog.getByText(t.heartPractice.gained)).toBeVisible();
    await expect(dialog.getByText(t.summary.xp)).toHaveCount(0);
    await button(page, t.lesson.backToMap).click();
    await expect(dialog.getByRole('heading', { name: t.noHearts.recoveredTitle })).toBeVisible();
    await expectGoodLayout(page, t.noHearts.start);
    await button(page, t.noHearts.start).last().click();
    await expect(dialog.getByText(lessons[2].verseText)).toBeVisible();
    await button(page, t.exit.open).click();
    await stat(page, t.hud.xp(25));
    await stat(page, new RegExp(`^${t.hud.hearts(1, MAX_HEARTS)}`));
    await stat(page, t.hud.streak(4, true));
    expect(problems).toEqual([]);
  });

  test(`las vidas del HUD abren la práctica mientras falte alguna (${name})`, async ({ page }) => {
    const exercises = await prepareHeartPractice(page, MAX_HEARTS - 1, [], edition);
    const problems = await openApp(page);
    const hearts = page.locator('header').getByRole('button', { name: t.hud.recoverHeart });
    await expectNoOverflow(page);
    await hearts.click();
    expect(exercises.every((exercise) => lessons[0].exercises.includes(exercise))).toBe(true);
    await play(page, exercises, all(true, 3), true, edition);
    await button(page, t.lesson.backToMap).click();
    await stat(page, t.hud.hearts(MAX_HEARTS, MAX_HEARTS));
    await expect(hearts).toHaveCount(0);
    await stat(page, t.hud.xp(25));
    expect(problems).toEqual([]);
  });
}

test('sin racha saluda la paloma, y el saludo se va al practicar', async ({ page }) => {
  await openApp(page);
  await expect(page.getByText('¡Te damos la bienvenida!')).toBeVisible();
  await lessonNode(page, lessons[0]).click();
  await play(page, lessons[0].exercises, all(true, 4));
  await button(page, spanish.t.lesson.backToMap).click();
  await expect(page.locator('main [data-mood]')).toHaveCount(0);
  await page.clock.setSystemTime('2026-12-25T18:00:00Z');
  await page.clock.runFor(30_000);
  await expect(page.getByText('Tu racha está descansando')).toBeVisible();
  await expect(page.locator('main [data-mood="resting"]')).toBeVisible();
});

test('la app sigue el idioma del dispositivo hasta que se elige otro', async ({ browser }) => {
  const open = async (locale: string) => {
    const context = await browser.newContext({ locale, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await skipGuide(page);
    await page.goto('/');
    return page;
  };
  await expect(button(await open('fr-FR'), 'Aprender')).toBeVisible();
  const page = await open('en-US');
  await button(page, 'Profile').click();
  await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
  await page.locator('label', { hasText: 'Español' }).click();
  await page.reload();
  await expect(button(page, 'Aprender')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});
