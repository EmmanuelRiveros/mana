import { expect, test, type Page } from '@playwright/test';
import {
  answer,
  button,
  chooseRoute,
  continueButton,
  exodusLessons,
  expectGoodLayout,
  lessonNode,
  lessons,
  openApp,
  play,
  portuguese,
  spanish,
  turnOffAutoRead,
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

test('se escucha el audio grabado, uno a la vez, y otro toque lo detiene', async ({ page }) => {
  await turnOffAutoRead(page);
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
  await turnOffAutoRead(page);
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
    localStorage.setItem(
      'mana-settings',
      JSON.stringify({ version: 2, state: { language: 'pt', autoRead: false } }),
    ),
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
  await turnOffAutoRead(page);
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

const autoReadSwitch = (page: Page) => page.getByRole('switch', { name: t.settings.autoRead });
const voiceLines = (...texts: string[]) => texts.map((text) => `es-MX: ${text}`);

/** Las veces que empezó a sonar un audio grabado: cuál y a qué velocidad. Con `block`, el navegador no deja sonar nada. */
async function watchRecordings(page: Page) {
  await page.addInitScript(() => {
    const names = new Map<Blob, string>();
    const urls = new Map<string, string>();
    const state = { played: [] as [string, number][], block: false };
    Object.assign(window, { recordings: state });
    const readBlob = Response.prototype.blob;
    Response.prototype.blob = async function () {
      const blob = await readBlob.call(this);
      names.set(blob, this.url.split('/').at(-1)!);
      return blob;
    };
    const createUrl = URL.createObjectURL;
    URL.createObjectURL = (blob: Blob) => {
      const url = createUrl(blob);
      urls.set(url, names.get(blob) ?? '');
      return url;
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = async function () {
      if (state.block) throw new DOMException('blocked', 'NotAllowedError');
      const name = urls.get(this.src);
      await play.call(this);
      if (name) state.played.push([name, this.playbackRate]);
    };
  });
  type RecordingsWindow = { recordings: { played: [string, number][]; block: boolean } };
  return {
    played: () => page.evaluate(() => (window as unknown as RecordingsWindow).recordings.played),
    block: (block: boolean) =>
      page.evaluate((block) => {
        (window as unknown as RecordingsWindow).recordings.block = block;
      }, block),
  };
}

test('para alguien nuevo la lectura automática empieza encendida y lee intro, ejercicio y explicación', async ({
  page,
}) => {
  await fakeDeviceVoice(page);
  await withoutRecordings(page);
  const problems = await openApp(page, null);
  await button(page, t.nav.profile).click();
  await expect(autoReadSwitch(page)).toBeChecked();
  await button(page, t.nav.learn).click();

  await continueButton(page).click();
  const [first, second] = unrecorded.exercises;
  const read = [unrecorded.verseText];
  const expectRead = () => expect.poll(() => spoken(page)).toEqual(voiceLines(...read));
  await expectRead();
  await finishVoice(page);
  read.push(unrecorded.contextNote);
  await expectRead();
  // Pasar al ejercicio corta la intro y lee el enunciado.
  await button(page, t.lesson.start).click();
  read.push(first.prompt);
  await expectRead();
  // Al comprobar se calla, y tras una pausa lee la explicación.
  await answer(page, first, true);
  await button(page, t.lesson.check).click();
  read.push(first.explanation);
  await expectRead();
  const banner = page.locator('[data-verdict]');
  await expect(banner.getByRole('button', { name: t.speech.stop, exact: true })).toBeVisible();
  // «Continuar» la corta enseguida: solo suena el enunciado siguiente.
  await button(page, t.lesson.continue).click();
  read.push(second.prompt);
  await expectRead();
  await expect(stop(page)).toHaveCount(1);
  expect(problems).toEqual([]);
});

test('«Continuar» durante la pausa cancela la explicación, y cerrar la lección lo calla todo', async ({
  page,
}) => {
  await fakeDeviceVoice(page);
  await withoutRecordings(page);
  // Con el reloj detenido, la pausa dura lo que diga la prueba.
  await openApp(page);
  await continueButton(page).click();
  await button(page, t.lesson.start).click();
  const [first, second] = unrecorded.exercises;
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe(`es-MX: ${first.prompt}`);
  await answer(page, first, true);
  // Los dos toques en el mismo instante, antes de que pasen los 300 ms.
  await button(page, t.lesson.check).evaluate(async (check: HTMLButtonElement, label) => {
    check.click();
    // Lo justo para que se dibuje el banner, sin que pase el tiempo.
    for (let turn = 0; turn < 50; turn++) await Promise.resolve();
    const next = [...document.querySelectorAll('button')].find((other) => other.textContent === label);
    if (!next) throw new Error('no apareció «Continuar»');
    next.click();
  }, t.lesson.continue);
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe(`es-MX: ${second.prompt}`);
  await page.waitForTimeout(600);
  expect(await spoken(page)).not.toContain(`es-MX: ${first.explanation}`);

  // Con la explicación sonando, salir también la detiene.
  await answer(page, second, false);
  await button(page, t.lesson.check).click();
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe(`es-MX: ${second.explanation}`);
  await expect(stop(page)).toBeVisible();
  await button(page, t.exit.open).click();
  await button(page, t.exit.confirm).last().click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const count = (await spoken(page)).length;
  await finishVoice(page);
  await page.waitForTimeout(400);
  expect(await spoken(page)).toHaveLength(count);
});

for (const speechRate of [0.85, 1, 1.25]) {
  test(`la explicación automática usa el audio grabado, a la velocidad de Perfil (${speechRate}×)`, async ({
    page,
  }) => {
    await fakeDeviceVoice(page);
    const recordings = await watchRecordings(page);
    await page.addInitScript(
      (saved) => localStorage.setItem('mana-settings', saved),
      JSON.stringify({ version: 2, state: { language: 'es', soundOn: true, speechRate } }),
    );
    const problems = await openApp(page);
    await continueButton(page).click();
    await button(page, t.lesson.start).click();
    const [exercise] = unrecorded.exercises;
    await expect.poll(async () => (await recordings.played()).at(-1)?.[0]).toBe(`${exercise.id}-prompt.mp3`);
    await answer(page, exercise, true);
    await button(page, t.lesson.check).click();
    await expect
      .poll(async () => (await recordings.played()).at(-1))
      .toEqual([`${exercise.id}-explanation.mp3`, speechRate]);
    await button(page, t.lesson.continue).click();
    await expect(page.locator('audio')).toHaveCount(0);
    expect(await spoken(page)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test('si el navegador bloquea el audio no se nota, y la bocina sirve en cuanto lo permite', async ({
  page,
}) => {
  await fakeDeviceVoice(page);
  const recordings = await watchRecordings(page);
  const problems = await openApp(page);
  await recordings.block(true);
  await continueButton(page).click();
  await button(page, t.lesson.start).click();
  const [exercise] = unrecorded.exercises;
  await answer(page, exercise, true);
  await button(page, t.lesson.check).click();
  await page.waitForTimeout(600);
  const listen = button(page, t.speech.explanation);
  await expect(listen).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(await recordings.played()).toEqual([]);

  await recordings.block(false);
  await listen.click();
  await expect
    .poll(async () => (await recordings.played()).at(-1)?.[0])
    .toBe(`${exercise.id}-explanation.mp3`);
  await button(page, t.lesson.continue).click();
  await expect(
    page.getByRole('dialog').getByRole('heading', { name: unrecorded.exercises[1].prompt }),
  ).toBeVisible();
  expect(problems).toEqual([]);
});

test('quien ya tenía la lectura automática apagada la conserva así, y no se lee nada solo', async ({
  page,
}) => {
  await fakeDeviceVoice(page);
  await withoutRecordings(page);
  // Lo que guardaba la versión anterior: todos los ajustes, también los que nadie había tocado.
  await page.addInitScript(() => {
    if (localStorage.getItem('mana-settings')) return;
    const state = { language: 'es', soundOn: true, autoRead: false, speechRate: 1, routeId: null };
    localStorage.setItem('mana-settings', JSON.stringify({ version: 2, state }));
  });
  await openApp(page, null);
  await continueButton(page).click();
  await button(page, t.lesson.start).click();
  const [exercise] = unrecorded.exercises;
  await answer(page, exercise, true);
  await button(page, t.lesson.check).click();
  await expect(button(page, t.speech.explanation)).toBeVisible();
  await page.waitForTimeout(600);
  expect(await spoken(page)).toEqual([]);
  await button(page, t.exit.open).click();
  await button(page, t.exit.confirm).last().click();
  await button(page, t.nav.profile).click();
  await expect(autoReadSwitch(page)).not.toBeChecked();

  // Encenderla también se recuerda.
  await autoReadSwitch(page).click();
  await page.reload();
  await button(page, t.nav.profile).click();
  await expect(autoReadSwitch(page)).toBeChecked();
});

test('las bocinas quedan lejos de los botones principales y son cómodas de tocar', async ({ page }) => {
  await turnOffAutoRead(page);
  await openApp(page);
  await lessonNode(page, unrecorded).click();
  const start = (await button(page, t.lesson.start).boundingBox())!;
  const scroller = page.locator('[data-scroller]');
  // A cualquier altura a la que se deje la intro, ninguna bocina se puede tocar pegada al botón.
  const steps = await scroller.evaluate((element) => element.scrollHeight - element.clientHeight);
  for (let top = 0; top <= steps + 20; top += 20) {
    await scroller.evaluate((element, top) => element.scrollTo(0, top), top);
    const { y, height } = (await scroller.boundingBox())!;
    expect(start.y - (y + height)).toBeGreaterThanOrEqual(16);
  }
  await button(page, t.lesson.start).click();
  for (const [index, exercise] of unrecorded.exercises.entries()) {
    await answer(page, exercise, index % 2 === 0);
    await button(page, t.lesson.check).click();
    const listen = button(page, t.speech.explanation);
    await expectGoodLayout(page, t.lesson.continue);
    await expect(listen).toBeInViewport({ ratio: 0.99 });
    // Se mide cuando el banner ya no se mueve.
    await expect(async () => {
      const [speaker, next] = [
        (await listen.boundingBox())!,
        (await button(page, t.lesson.continue).boundingBox())!,
      ];
      expect(speaker.width).toBeGreaterThanOrEqual(44);
      expect(speaker.height).toBeGreaterThanOrEqual(44);
      expect(next.y - (speaker.y + speaker.height)).toBeGreaterThanOrEqual(40);
    }).toPass();
    await button(page, t.lesson.continue).click();
  }
});

test('la velocidad se elige en Perfil, se recuerda y vale para el audio y la voz del dispositivo', async ({
  page,
}) => {
  await turnOffAutoRead(page);
  await fakeDeviceVoice(page);
  await page.addInitScript(() => {
    const played: [number, boolean][] = [];
    Object.assign(window, { played });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = async function () {
      // Se mira antes: el silencio con el que se pide permiso puede acabar cuando ya se cargó el audio.
      const isRecording = this.src.startsWith('blob:');
      await play.call(this);
      if (isRecording) played.push([this.playbackRate, this.preservesPitch]);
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
