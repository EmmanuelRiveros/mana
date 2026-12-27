import { expect, test, type Page } from '@playwright/test';
import {
  answer,
  button,
  dailyVerses,
  english,
  expectGoodLayout,
  expectNoOverflow,
  lessonNode,
  lessons,
  openApp,
  portuguese,
  spanish,
  verseCard,
} from './helpers';

const [lesson] = lessons;

/**
 * Anota lo que copia la app en vez de copiarlo: el portapapeles es el del equipo, y todas las pruebas lo comparten.
 * `modern` es `navigator.clipboard`; `legacy`, la forma antigua. `false` hace que esa forma falle.
 */
async function watchCopies(page: Page, { modern = true, legacy = true } = {}) {
  const copies: string[] = [];
  await page.exposeFunction('noteCopy', (text: string) => void copies.push(text));
  await page.addInitScript(
    ([modern, legacy]) => {
      const { noteCopy } = window as unknown as { noteCopy: (text: string) => void };
      const writeText = async (text: string) => noteCopy(text);
      Object.defineProperty(navigator, 'clipboard', { value: modern ? { writeText } : undefined });
      document.execCommand = () => {
        const field = document.activeElement as HTMLTextAreaElement;
        if (legacy) noteCopy(field.value.slice(field.selectionStart, field.selectionEnd));
        return legacy;
      };
    },
    [modern, legacy],
  );
  return copies;
}

const reportDialog = (page: Page, { t } = spanish) => page.getByRole('dialog', { name: t.report.title });
const saved = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage }));

for (const edition of [spanish, english, portuguese]) {
  test(`desde Perfil se copia una sugerencia y se cierra con Escape (${edition.language})`, async ({
    page,
  }) => {
    const { t, language } = edition;
    await page.addInitScript(
      (settings) => localStorage.setItem('mana-settings', settings),
      JSON.stringify({ version: 2, state: { language } }),
    );
    const copies = await watchCopies(page);
    const problems = await openApp(page);
    await button(page, t.nav.profile).click();
    await expectNoOverflow(page);
    const before = await saved(page);
    await button(page, t.report.open).click();

    const dialog = reportDialog(page, edition);
    await expect(dialog.getByRole('radio', { name: t.report.categories.idea })).toBeChecked();
    // Sin variables de entorno no hay a dónde enviarlo, y no queda ningún enlace.
    await expect(dialog.getByRole('link')).toHaveCount(0);
    await dialog.getByText(t.report.categories.other, { exact: true }).click();
    await dialog.getByRole('textbox').fill('Me gusta la paloma');
    await button(page, t.report.copy).scrollIntoViewIfNeeded();
    await expectGoodLayout(page, t.report.copy);
    await button(page, t.report.copy).click();
    await expect(dialog.getByRole('status')).toHaveText(t.report.copied);
    await expect(dialog.getByRole('status')).toBeInViewport({ ratio: 0.99 });
    await expectNoOverflow(page);
    const [copy] = copies;
    expect(copy).toContain(`${t.report.subject(t.report.categories.other)}\n\nMe gusta la paloma\n\n`);
    expect(copy).toContain(`${t.report.data.language}: ${language}\n`);
    expect(copy).toContain(`${t.report.data.openedIn}: ${t.report.data.browser}\n`);
    expect(copy).toContain(`${t.report.data.time}: 2026-12-22 11:00`);
    expect(copy).not.toContain(t.report.data.lesson);

    // Sin los datos técnicos, el aviso de antes ya no vale y el mensaje no los lleva.
    await dialog.getByRole('checkbox').uncheck();
    await expect(dialog.getByRole('status')).toBeEmpty();
    await button(page, t.report.copy).click();
    await expect.poll(() => copies.length).toBe(2);
    expect(copies[1]).toBe(`${t.report.subject(t.report.categories.other)}\n\nMe gusta la paloma`);

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(button(page, t.report.open)).toBeFocused();
    expect(await saved(page)).toBe(before);
    expect(problems).toEqual([]);
  });
}

test('desde una lección dice dónde está, y al cerrarlo todo sigue como estaba', async ({ page }) => {
  const { t } = spanish;
  const copies = await watchCopies(page);
  const problems = await openApp(page);
  await lessonNode(page, lesson).click();
  const open = button(page, t.report.openInLesson);
  const dialog = reportDialog(page);
  const copyFrom = async () => {
    await open.click();
    await button(page, t.report.copy).click();
    await expect(dialog.getByRole('status')).toHaveText(t.report.copied);
  };

  // En la intro aún no hay ejercicio.
  await copyFrom();
  expect(copies[0]).toMatch(new RegExp(`Ruta: ${spanish.routes[0].id}\nLección: ${lesson.id}$`));
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();

  await button(page, t.lesson.start).click();
  const [first, second] = lesson.exercises;
  await expect(page.getByRole('heading', { name: first.prompt })).toBeVisible();
  await answer(page, first, true);
  await button(page, t.lesson.check).click();
  await button(page, t.lesson.continue).click();
  await expect(page.getByRole('heading', { name: second.prompt })).toBeVisible();
  await answer(page, second, true);
  await expectGoodLayout(page, t.lesson.check);
  const before = await saved(page);
  await copyFrom();
  await expect(dialog.getByRole('radio', { name: t.report.categories.text })).toBeChecked();
  expect(copies[1]).toMatch(new RegExp(`Ejercicio: 2 de ${lesson.exercises.length} \\(${second.id}\\)$`));
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();

  // La lección sigue abierta, con la respuesta puesta y sin comprobar.
  await expect(button(page, t.lesson.check)).toBeEnabled();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  expect(await saved(page)).toBe(before);
  await button(page, t.lesson.check).click();
  await expect(page.getByRole('dialog').getByText(t.lesson.correct)).toBeVisible();
  expect(problems).toEqual([]);
});

test('en el versículo del día lleva su id', async ({ page }) => {
  const { t } = spanish;
  const copies = await watchCopies(page);
  await openApp(page);
  await verseCard(page).click();
  await button(page, t.report.openInLesson).click();
  await button(page, t.report.copy).click();
  await expect.poll(() => copies.length).toBe(1);
  const id = copies[0].match(/Versículo del día: (.+)$/)?.[1];
  expect(dailyVerses.map((verse) => verse.id)).toContain(id);
});

test('se cierra con × y tocando fuera, pero no al soltar fuera un texto que se selecciona', async ({
  page,
}) => {
  const { t } = spanish;
  await openApp(page);
  await button(page, t.nav.profile).click();
  const open = button(page, t.report.open);
  const dialog = reportDialog(page);

  await open.click();
  await button(page, t.close).click();
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();

  await open.click();
  const comment = dialog.getByRole('textbox');
  await comment.fill('Un texto a medias');
  await comment.scrollIntoViewIfNeeded();
  const box = (await comment.boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + 25);
  await page.mouse.down();
  await page.mouse.move(box.x + 20, 5, { steps: 4 });
  await page.mouse.up();
  await expect(comment).toHaveValue('Un texto a medias');

  await page.mouse.click(box.x + 20, 5);
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('sin navigator.clipboard se copia de la forma antigua, y si tampoco se puede queda el texto a la vista', async ({
  page,
  context,
}) => {
  const { t } = spanish;
  const copies = await watchCopies(page, { modern: false });
  await openApp(page);
  await button(page, t.nav.profile).click();
  await button(page, t.report.open).click();
  await button(page, t.report.copy).click();
  await expect(reportDialog(page).getByRole('status')).toHaveText(t.report.copied);
  expect(copies[0]).toContain(t.report.subject(t.report.categories.idea));
  await expect(button(page, t.report.copy)).toBeFocused();

  const blocked = await context.newPage();
  await watchCopies(blocked, { modern: false, legacy: false });
  await openApp(blocked);
  await button(blocked, t.nav.profile).click();
  await button(blocked, t.report.open).click();
  await button(blocked, t.report.copy).click();
  const dialog = reportDialog(blocked);
  await expect(dialog.getByRole('status')).toHaveText(t.report.copyFailed);
  await expect(dialog.getByRole('textbox', { name: t.report.message })).toHaveValue(
    new RegExp(`^${t.report.subject(t.report.categories.idea)}`),
  );
  await expectNoOverflow(blocked);
});
