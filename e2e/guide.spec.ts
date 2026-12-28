import { expect, test, type Page } from '@playwright/test';
import {
  button,
  continueButton,
  english,
  expectNoOverflow,
  lessons,
  portuguese,
  spanish,
  verseCard,
} from './helpers';

const { t } = spanish;
const guide = (page: Page) => page.locator('[data-guide]');
const spot = (page: Page) => page.locator('[data-guide-spot]');

/** Abre la app sin cerrar la guía por adelantado, con lo que haya guardado. */
async function open(
  page: Page,
  { language = 'es', progress }: { language?: string; progress?: object } = {},
) {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(String(error)));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text());
  });
  await page.addInitScript(
    ([settings, progress]) => {
      if (localStorage.getItem('mana-settings')) return;
      localStorage.setItem('mana-settings', settings);
      if (progress) localStorage.setItem('mana-progress', progress);
    },
    [
      JSON.stringify({ version: 2, state: { language } }),
      progress ? JSON.stringify({ version: 3, state: progress }) : '',
    ],
  );
  await page.goto('/');
  return problems;
}

/** La tarjeta y sus botones se ven enteros, y lo iluminado es lo que toca. */
async function expectStep(page: Page, target: ReturnType<typeof verseCard>, labels: string[]) {
  const size = page.viewportSize()!;
  await expect(async () => {
    const box = (await guide(page).locator('> div').last().boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    expect(box.y + box.height).toBeLessThanOrEqual(size.height);
    const [lit, real] = [(await spot(page).boundingBox())!, (await target.boundingBox())!];
    expect(Math.abs(lit.x + 6 - real.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(lit.y + 6 - real.y)).toBeLessThanOrEqual(1);
  }).toPass();
  for (const label of labels) {
    const action = guide(page).getByRole('button', { name: label, exact: true });
    await expect(action).toBeInViewport({ ratio: 0.99 });
    expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await action.click({ trial: true });
  }
  await expectNoOverflow(page);
}

for (const edition of [spanish, english, portuguese]) {
  const { t, language } = edition;
  test(`la guía sale la primera vez, se recorre y no vuelve; se reabre desde Perfil (${language})`, async ({
    page,
  }) => {
    const problems = await open(page, { language });
    const walk = async () => {
      await expect(guide(page)).toHaveAccessibleName(t.guide.continueTitle);
      await expect(guide(page)).toContainText(t.guide.continueDetail(t.continueBar.start));
      await expect(guide(page)).toContainText(t.countOf(1, 2));
      await expect(guide(page).getByRole('button', { name: t.guide.next })).toBeFocused();
      // También con la letra más grande.
      for (const size of ['20px', '16px']) {
        await page.evaluate((size) => (document.documentElement.style.fontSize = size), size);
        await expectStep(page, continueButton(page), [t.guide.skip, t.guide.next]);
      }
      await page.keyboard.press('Enter');
      await expect(guide(page)).toHaveAccessibleName(t.guide.verseTitle);
      await expect(guide(page)).toContainText(t.guide.verseDetail);
      await expectStep(page, verseCard(page), [t.guide.skip, t.guide.done]);
      await guide(page).getByRole('button', { name: t.guide.done }).click();
      await expect(guide(page)).toHaveCount(0);
    };
    await walk();
    await page.reload();
    await expect(continueButton(page)).toBeVisible();
    await expect(guide(page)).toHaveCount(0);

    await button(page, t.nav.profile).click();
    await button(page, t.settings.guide).click();
    await walk();
    expect(problems).toEqual([]);
  });
}

for (const [how, skip] of [
  ['«Omitir»', (page: Page) => button(page, t.guide.skip).click()],
  ['Escape', (page: Page) => page.keyboard.press('Escape')],
] as const) {
  test(`la guía se cierra con ${how} y no reaparece`, async ({ page }) => {
    await open(page);
    await expect(guide(page)).toBeVisible();
    await skip(page);
    await expect(guide(page)).toHaveCount(0);
    await page.reload();
    await expect(continueButton(page)).toBeVisible();
    await expect(guide(page)).toHaveCount(0);
  });
}

test('tocar lo iluminado cierra la guía y lo abre', async ({ page }) => {
  await open(page);
  await spot(page).click();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.getByRole('dialog').getByText(lessons[0].verseText)).toBeVisible();
});

test('con progreso anterior no sale sola, y desde Perfil habla del botón que se ve', async ({ page }) => {
  const progress = {
    xp: 10,
    streak: 1,
    bestStreak: 1,
    lastStudyDate: '2026-12-21',
    hearts: 10,
    heartsUpdatedAt: 0,
    completedLessonIds: [lessons[0].id],
    lastDailyVerseDate: null,
    completedVerseIds: [],
  };
  await open(page, { progress });
  await expect(continueButton(page)).toBeVisible();
  await expect(guide(page)).toHaveCount(0);
  await button(page, t.nav.profile).click();
  await button(page, t.settings.guide).click();
  await expect(guide(page)).toContainText(t.guide.continueDetail(t.continueBar.next));
});

test('con «reducir movimiento» la guía no se desplaza', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await button(page, t.guide.next).click();
  await expect(guide(page)).toHaveAccessibleName(t.guide.verseTitle);
  await expect(spot(page)).toHaveCSS('transform', 'none');
  await expect(spot(page)).toHaveCSS('transition-duration', '0s');
});
