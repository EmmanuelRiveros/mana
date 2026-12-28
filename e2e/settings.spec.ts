import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  button,
  english,
  expectGoodLayout,
  expectNoOverflow,
  lessons,
  openApp,
  portuguese,
  spanish,
} from './helpers';

const { t } = spanish;
const PROGRESS = {
  xp: 25,
  streak: 3,
  bestStreak: 4,
  lastStudyDate: '2026-12-21',
  hearts: 10,
  heartsUpdatedAt: 0,
  completedLessonIds: lessons.slice(0, 2).map((lesson) => lesson.id),
  lastDailyVerseDate: null,
  completedVerseIds: [],
  name: 'Rut',
  avatarId: 'fish',
};
/** Una copia anterior a «Continuar» no trae la última lección, y al importarla queda vacía. */
const NO_LAST_LESSON = { lastRouteId: null, lastLessonId: null, inProgressLesson: null };

async function openSettings(page: Page, { t, language } = spanish) {
  await page.addInitScript(
    ([progress, settings]) => {
      if (localStorage.getItem('mana-progress')) return;
      localStorage.setItem('mana-progress', progress);
      localStorage.setItem('mana-settings', settings);
    },
    [
      JSON.stringify({ version: 3, state: PROGRESS }),
      JSON.stringify({ version: 2, state: { language, soundOn: false, autoRead: false, speechRate: 1.25 } }),
    ],
  );
  const problems = await openApp(page);
  await button(page, t.nav.profile).click();
  return problems;
}

/** Elige un archivo como lo haría una persona, desde el botón de importar. */
async function chooseFile(page: Page, content: string, { t } = spanish) {
  const chooser = page.waitForEvent('filechooser');
  await button(page, t.settings.importProgress).click();
  await (
    await chooser
  ).setFiles({
    name: 'copia.json',
    mimeType: 'application/json',
    buffer: Buffer.from(content),
  });
}
const savedProgress = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mana-progress')!).state);

test('el progreso se exporta, se reinicia y se recupera de la copia sin tocar los ajustes', async ({
  page,
}) => {
  const problems = await openSettings(page);
  const downloading = page.waitForEvent('download');
  await button(page, t.settings.exportProgress).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('mana-progreso-2026-12-22.json');
  const copy = readFileSync(await download.path(), 'utf8');
  expect(JSON.parse(copy)).toMatchObject({ app: 'mana', version: 3, progress: PROGRESS });
  await expect(page.getByRole('status').filter({ hasText: t.transfer.exported })).toBeVisible();

  await button(page, t.settings.reset).click();
  await button(page, t.reset.confirm).click();
  await button(page, t.nav.profile).click();
  expect((await savedProgress(page)).xp).toBe(0);

  await chooseFile(page, copy);
  const dialog = page.getByRole('dialog', { name: t.transfer.confirmTitle });
  await expect(dialog.getByText(t.transfer.summary(2, 25))).toBeVisible();
  await expect(dialog.getByText(t.transfer.savedOn('22 de diciembre de 2026'))).toBeVisible();
  await button(page, t.transfer.cancel).click();
  await expect(dialog).toHaveCount(0);
  expect((await savedProgress(page)).xp).toBe(0);

  // El mismo archivo se puede volver a elegir.
  await chooseFile(page, copy);
  await button(page, t.transfer.confirm).scrollIntoViewIfNeeded();
  await expectGoodLayout(page, t.transfer.confirm);
  await button(page, t.transfer.confirm).click();
  await expect(page.getByRole('status').filter({ hasText: t.transfer.imported })).toBeVisible();
  await page.reload();
  expect(await savedProgress(page)).toEqual({ ...PROGRESS, ...NO_LAST_LESSON });
  await button(page, t.nav.profile).click();
  await expect(page.getByText('Rut', { exact: true })).toBeVisible();
  await expect(page.getByRole('switch', { name: t.settings.sounds })).not.toBeChecked();
  await expect(page.getByRole('switch', { name: t.settings.autoRead })).not.toBeChecked();
  await expect(page.getByRole('radio', { name: '1.25×' })).toBeChecked();
  expect(problems).toEqual([]);
});

for (const edition of [spanish, english, portuguese]) {
  test(`un archivo que no sirve se explica y no cambia nada (${edition.language})`, async ({ page }) => {
    const { t } = edition;
    const problems = await openSettings(page, edition);
    await expectNoOverflow(page);
    for (const [content, message] of [
      ['{"app": "mana", "vers', t.transfer.errors.damaged],
      ['{"app": "otra"}', t.transfer.errors.not_mana],
      ['{"app": "mana", "version": 99, "progress": {}}', t.transfer.errors.newer_version],
    ]) {
      await chooseFile(page, content, edition);
      await expect(
        page.getByRole('dialog', { name: t.transfer.errorTitle }).getByText(message),
      ).toBeVisible();
      await expectGoodLayout(page, t.transfer.dismiss);
      await button(page, t.transfer.dismiss).click();
    }
    expect(await savedProgress(page)).toEqual(PROGRESS);
    expect(problems).toEqual([]);
  });
}

test('los textos de las pestañas se ven enteros, también sobre la barra de gestos del teléfono', async ({
  page,
}) => {
  await openApp(page);
  const { width } = page.viewportSize()!;
  const cdp = await page.context().newCDPSession(page);
  for (const height of [page.viewportSize()!.height, 460, 320]) {
    await page.setViewportSize({ width, height });
    for (const inset of [0, 34]) {
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: inset, bottomMax: inset } });
      for (const id of ['learn', 'verses', 'explore', 'profile'] as const) {
        const tab = button(page, t.nav[id]);
        await expect
          .poll(async () => {
            const box = (await tab.boundingBox())!;
            return box.y + box.height;
          })
          .toBeLessThanOrEqual(height - inset);
        const isClipped = await tab.evaluate(
          (element) =>
            element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth,
        );
        expect(isClipped).toBe(false);
      }
    }
  }
  // El final de la página no queda debajo de la barra.
  await button(page, t.nav.profile).click();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const last = (await button(page, t.settings.reset).boundingBox())!;
  const nav = (await page.getByRole('navigation').boundingBox())!;
  expect(last.y + last.height).toBeLessThanOrEqual(nav.y);
});
