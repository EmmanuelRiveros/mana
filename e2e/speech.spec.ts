import { expect, test, type Page } from '@playwright/test';
import {
  answer,
  button,
  chooseRoute,
  exodusLessons,
  expectGoodLayout,
  lessonNode,
  lessons,
  openApp,
  play,
  portuguese,
  spanish,
} from './helpers';

const { t, routes } = spanish;
/** Una lección que se escucha con sus audios grabados. */
const recorded = exodusLessons[0];
/** Una lección que nunca los tiene en estas pruebas. */
const unrecorded = lessons[0];
const stop = (page: Page) => button(page, t.speech.stop);

/** Cambia la voz del dispositivo por una que apunta lo que lee y no termina hasta que se le dice. */
async function fakeDeviceVoice(page: Page) {
  await page.addInitScript(() => {
    const voice = { spoken: [] as string[], rates: [] as number[], finish: () => {} };
    let last: SpeechSynthesisUtterance | undefined;
    Object.assign(window, { voice });
    voice.finish = () => last?.onend?.(new Event('end') as SpeechSynthesisEvent);
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speak(utterance: SpeechSynthesisUtterance) {
          if (!utterance.text) return;
          last = utterance;
          voice.spoken.push(`${utterance.lang}: ${utterance.text}`);
          voice.rates.push(utterance.rate);
        },
        cancel: () => {},
      },
    });
  });
}
type VoiceWindow = { voice: { spoken: string[]; finish: () => void } };
const spoken = (page: Page) => page.evaluate(() => (window as unknown as VoiceWindow).voice.spoken);
const finishVoice = (page: Page) => page.evaluate(() => (window as unknown as VoiceWindow).voice.finish());

/** Deja sin publicar los audios, como en un texto nuevo que aún no lo tiene. En todo el contexto, para que valga también en el service worker. */
const withoutRecordings = (page: Page) =>
  page
    .context()
    .route('**/audio/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<html>' }),
    );

async function turnOnAutoRead(page: Page) {
  await button(page, t.nav.profile).click();
  const autoRead = page.getByRole('switch', { name: t.settings.autoRead });
  await expect(autoRead).not.toBeChecked();
  await autoRead.click();
  await expect(autoRead).toBeChecked();
  await button(page, t.nav.learn).click();
}

test('se escucha el audio grabado, uno a la vez, y otro toque lo detiene', async ({ page }) => {
  await fakeDeviceVoice(page);
  const problems = await openApp(page);
  await chooseRoute(page, routes[1]);
  await lessonNode(page, recorded).click();
  const audio = page.waitForResponse(`**/audio/es/${recorded.id}-verse.mp3`);
  await button(page, t.speech.verse(recorded.verseRef)).click();
  expect((await audio).headers()['content-type']).toBe('audio/mpeg');
  await expect(stop(page)).toBeVisible();
  await stop(page).click();
  await expect(stop(page)).toHaveCount(0);

  await button(page, t.speech.verse(recorded.verseRef)).click();
  await button(page, t.speech.context).click();
  await expect(button(page, t.speech.verse(recorded.verseRef))).toBeVisible();
  await expect(stop(page)).toHaveCount(1);
  await button(page, t.lesson.start).click();
  await expect(page.getByRole('heading', { name: recorded.exercises[0].prompt })).toBeVisible();
  await expect(stop(page)).toHaveCount(0);

  // Al llegar al final, el botón vuelve solo a su estado normal.
  await button(page, t.speech.prompt).click();
  await expect(stop(page)).toBeVisible();
  await expect(button(page, t.speech.prompt)).toBeVisible({ timeout: 15_000 });
  expect(await spoken(page)).toEqual([]);
  expect(problems).toEqual([]);
});

test('sin audio grabado lee la voz del dispositivo, y se calla al cambiar de pantalla', async ({ page }) => {
  await fakeDeviceVoice(page);
  await withoutRecordings(page);
  const problems = await openApp(page);
  await lessonNode(page, unrecorded).click();
  await button(page, t.speech.context).click();
  await expect.poll(() => spoken(page)).toEqual([`es-MX: ${unrecorded.contextNote}`]);
  await finishVoice(page);
  await expect(stop(page)).toHaveCount(0);

  await button(page, t.speech.context).click();
  await expect(stop(page)).toBeVisible();
  await button(page, t.exit.open).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await lessonNode(page, unrecorded).click();
  await expect(button(page, t.speech.context)).toBeVisible();
  await play(page, unrecorded.exercises, [true, true, true, true]);
  await button(page, t.lesson.backToMap).click();
  await button(page, t.nav.verses).click();
  await button(page, t.speech.verse(unrecorded.verseRef)).click();
  await expect(stop(page)).toBeVisible();
  await button(page, t.nav.learn).click();
  await button(page, t.nav.verses).click();
  await expect(button(page, t.speech.verse(unrecorded.verseRef))).toBeVisible();
  expect(problems).toEqual([]);
});

test('en portugués, lo que no tiene audio lo lee una voz de Brasil', async ({ page }) => {
  await fakeDeviceVoice(page);
  await withoutRecordings(page);
  await page.addInitScript(() =>
    localStorage.setItem('mana-settings', JSON.stringify({ version: 2, state: { language: 'pt' } })),
  );
  await openApp(page);
  const lesson = portuguese.lessons[0];
  await lessonNode(page, lesson).click();
  const audio = page.waitForRequest(`**/audio/pt/${lesson.id}-verse.mp3`);
  await button(page, portuguese.t.speech.verse(lesson.verseRef)).click();
  await audio;
  await expect.poll(() => spoken(page)).toEqual([`pt-BR: ${lesson.verseText}`]);
});

test('cada ejercicio se puede escuchar: enunciado, afirmación y explicación', async ({ page }) => {
  await fakeDeviceVoice(page);
  await withoutRecordings(page);
  await openApp(page);
  await lessonNode(page, unrecorded).click();
  await button(page, t.lesson.start).click();
  for (const exercise of unrecorded.exercises) {
    await expect(page.getByRole('heading', { name: exercise.prompt })).toBeVisible();
    const before = (await spoken(page)).length;
    const expected = [exercise.prompt];
    await button(page, t.speech.prompt).click();
    await expect.poll(() => spoken(page)).toHaveLength(before + 1);
    if (exercise.type === 'true_false') {
      await button(page, t.speech.statement).click();
      expected.push(exercise.statement);
      await expect.poll(() => spoken(page)).toHaveLength(before + 2);
    }
    await answer(page, exercise, true);
    await button(page, t.lesson.check).click();
    await expect(stop(page)).toHaveCount(0);
    await button(page, t.speech.explanation).click();
    expected.push(exercise.explanation);
    await expect
      .poll(async () => (await spoken(page)).slice(before))
      .toEqual(expected.map((text) => `es-MX: ${text}`));
    await button(page, t.lesson.continue).scrollIntoViewIfNeeded();
    await expectGoodLayout(page, t.lesson.continue);
    await button(page, t.lesson.continue).click();
  }
});

test('la lectura automática empieza apagada, se recuerda y lee cada intro y cada ejercicio', async ({
  page,
}) => {
  await fakeDeviceVoice(page);
  await withoutRecordings(page);
  await page.goto('/');
  await lessonNode(page, unrecorded).click();
  await expect(button(page, t.lesson.start)).toBeVisible();
  expect(await spoken(page)).toEqual([]);
  await button(page, t.exit.open).click();
  await turnOnAutoRead(page);
  await page.reload();

  await lessonNode(page, unrecorded).click();
  const read = [`es-MX: ${unrecorded.verseText}`];
  await expect.poll(() => spoken(page)).toEqual(read);
  await finishVoice(page);
  read.push(`es-MX: ${unrecorded.contextNote}`);
  await expect.poll(() => spoken(page)).toEqual(read);
  // Pasar al ejercicio corta la intro y lee el enunciado.
  await button(page, t.lesson.start).click();
  read.push(`es-MX: ${unrecorded.exercises[0].prompt}`);
  await expect.poll(() => spoken(page)).toEqual(read);
  await expect(stop(page)).toBeVisible();
});

test('la velocidad se elige en Perfil, se recuerda y vale para el audio y la voz del dispositivo', async ({
  page,
}) => {
  await fakeDeviceVoice(page);
  await page.addInitScript(() => {
    const played: [number, boolean][] = [];
    Object.assign(window, { played });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = async function () {
      await play.call(this);
      if (this.src.startsWith('blob:')) played.push([this.playbackRate, this.preservesPitch]);
    };
  });
  const played = () => page.evaluate(() => (window as unknown as { played: unknown[] }).played);
  await openApp(page);
  await chooseRoute(page, routes[1]);
  const listen = async () => {
    await lessonNode(page, recorded).click();
    await button(page, t.speech.verse(recorded.verseRef)).click();
    await expect(stop(page)).toBeVisible();
  };
  await listen();
  await expect.poll(played).toEqual([[1, true]]);
  await button(page, t.exit.open).click();

  await button(page, t.nav.profile).click();
  await expect(page.getByRole('radio', { name: '1×', exact: true })).toBeChecked();
  await page.locator('label', { hasText: '0.85×' }).click();
  await page.reload();
  await button(page, t.nav.profile).click();
  await expect(page.getByRole('radio', { name: '0.85×' })).toBeChecked();
  await button(page, t.nav.learn).click();
  await listen();
  await expect.poll(played).toEqual([[0.85, true]]);
  await button(page, t.exit.open).click();

  await button(page, t.nav.profile).click();
  await page.locator('label', { hasText: '1.25×' }).click();
  await button(page, t.nav.learn).click();
  await withoutRecordings(page);
  await lessonNode(page, recorded).click();
  await button(page, t.speech.context).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { voice: { rates: number[] } }).voice.rates))
    .toEqual([1.25]);
});
