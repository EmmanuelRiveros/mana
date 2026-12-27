/**
 * Genera los audios que falten en public/audio/{idioma}/, con la voz de cada idioma, que está en scripts/voice/.
 *
 *   npm run make:audio                                       todo lo que falte, en los idiomas que ya tienen voz
 *   npm run make:audio -- --lang es --units u1 --daily 3     solo esas unidades y los 3 primeros versículos diarios
 *   npm run make:audio -- --lang pt --seed 43               otra versión, si la primera salió mal
 *   npm run make:audio -- --dry-run                          dice qué falta, sin generar nada
 *
 * Un idioma sin su voz en scripts/voice/ se salta: así no se genera nada hasta haberla aprobado.
 *
 * Usa qwentts.cpp con Qwen3-TTS 1.7B Base en este equipo. Se busca en audio-test/, o en la carpeta de MANA_TTS_DIR.
 * Si cambia un texto, hay que borrar su .mp3 para que se vuelva a generar.
 */
import { spawn, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { LANGUAGES, type Language } from '../src/i18n';
import { narrateDailyVerse, narrateLesson, type Narration } from '../src/lib/narration';
import type { DailyVerse, Unit } from '../src/types/lesson';
import { toSpokenText } from './pronunciation';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TTS_DIR = resolve(ROOT, process.env.MANA_TTS_DIR ?? 'audio-test');
const DATA_FOLDERS: Record<Language, string> = { es: 'src/data', en: 'src/data/en', pt: 'src/data/pt' };
const TTS_LANGUAGES: Record<Language, string> = { es: 'Spanish', en: 'English', pt: 'Portuguese' };
const PORT = 8791;
const SERVER = `http://127.0.0.1:${PORT}`;
/** Si un audio sale con una duración imposible para su texto, se prueba con la siguiente. */
const FIRST_SEED = 42;
const ATTEMPTS = 3;
const LOUDNESS = -18;
const MAX_PEAK = -1.5;
/** Quita los graves que no son voz. */
const HIGHPASS = 'highpass=f=75';
/** Baja las respiraciones entre frases sin cortar consonantes. El umbral cuenta con que el volumen ya es `LOUDNESS`. */
const GATE = 'agate=threshold=-37dB:ratio=2:range=-15dB:attack=5:release=100:knee=6:detection=rms';

const { values: options } = parseArgs({
  options: {
    lang: { type: 'string' },
    units: { type: 'string' },
    daily: { type: 'string' },
    seed: { type: 'string', default: String(FIRST_SEED) },
    'dry-run': { type: 'boolean', default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function readContent<T>(language: Language, name: string): T {
  return JSON.parse(readFileSync(join(ROOT, DATA_FOLDERS[language], `${name}.json`), 'utf8'));
}

/** Los textos elegidos en la línea de comandos. Sin `--units` ni `--daily`, son todos. */
function selectNarrations(language: Language): Narration[] {
  const units = readContent<Unit[]>(language, 'units');
  const verses = readContent<DailyVerse[]>(language, 'dailyVerses');
  const everything = options.units === undefined && options.daily === undefined;
  const unitIds = options.units?.split(',') ?? [];
  for (const id of unitIds) if (!units.some((unit) => unit.id === id)) fail(`No existe la unidad «${id}».`);
  const dailyCount = everything ? verses.length : Number(options.daily ?? 0);
  if (!Number.isInteger(dailyCount) || dailyCount < 0) fail('--daily debe ser un número entero.');
  return [
    ...units
      .filter((unit) => everything || unitIds.includes(unit.id))
      .flatMap((unit) => unit.lessons.flatMap(narrateLesson)),
    ...verses.slice(0, dailyCount).flatMap(narrateDailyVerse),
  ];
}

/** Abre el servidor de voz, que carga el modelo una sola vez, y registra la voz de referencia de cada idioma. */
async function startVoice() {
  const engine = join(TTS_DIR, 'qwentts.cpp/build/tts-server.exe');
  const model = join(TTS_DIR, 'models/qwen-talker-1.7b-base-Q8_0.gguf');
  const codec = join(TTS_DIR, 'models/qwen-tokenizer-12hz-Q8_0.gguf');
  for (const file of [engine, model, codec]) if (!existsSync(file)) fail(`Falta ${file}`);
  const libraries = join(TTS_DIR, 'tools/mamba/envs/build/Library');
  const server = spawn(
    engine,
    [
      '--model',
      model,
      '--codec',
      codec,
      '--device',
      'Vulkan0',
      '--host',
      '127.0.0.1',
      '--port',
      String(PORT),
    ],
    {
      stdio: 'ignore',
      env: {
        ...process.env,
        PATH: [join(libraries, 'bin'), join(libraries, 'mingw-w64/bin'), process.env.PATH].join(delimiter),
        // Los programas que se dibujan encima de los juegos (Overwolf, OBS) se meten en Vulkan y lo hacen fallar.
        VK_LOADER_LAYERS_DISABLE: '~all~',
      },
    },
  );
  process.on('exit', () => server.kill());
  for (let attempt = 0; ; attempt++) {
    if (server.exitCode !== null) fail(`El servidor de voz se cerró con el código ${server.exitCode}.`);
    if (attempt === 120) fail('El servidor de voz no responde.');
    const ready = await fetch(`${SERVER}/health`).then(
      (response) => response.ok,
      () => false,
    );
    if (ready) break;
    await new Promise((done) => setTimeout(done, 500));
  }
  for (const language of languages) {
    await post('/v1/audio/voices', {
      name: language,
      ref_text: readFileSync(join(ROOT, `scripts/voice/${language}.txt`), 'utf8').trim(),
      wav_b64: readFileSync(join(ROOT, `scripts/voice/${language}.wav`)).toString('base64'),
    });
  }
  return server;
}

async function post(path: string, body: object) {
  const response = await fetch(SERVER + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
  return Buffer.from(await response.arrayBuffer());
}

function ffmpeg(...args: string[]) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { encoding: 'utf8' });
  if (result.error) fail(`No se pudo ejecutar ffmpeg: ${result.error.message}`);
  if (result.status !== 0) throw new Error(result.stderr.slice(-500));
  return result.stderr;
}

/** Limpia el sonido, mide el volumen y guarda el .mp3 mono a 48 kbps con todos los audios igual de fuertes. */
function convert(wav: string, mp3: string) {
  const report = ffmpeg('-i', wav, '-af', `${HIGHPASS},loudnorm=print_format=json`, '-f', 'null', '-');
  const { input_i, input_tp } = JSON.parse(
    report.slice(report.lastIndexOf('{'), report.lastIndexOf('}') + 1),
  );
  const gain = Math.min(LOUDNESS - Number(input_i), MAX_PEAK - Number(input_tp));
  if (!Number.isFinite(gain)) throw new Error('el audio está en silencio');
  ffmpeg(
    '-i',
    wav,
    '-af',
    `${HIGHPASS},volume=${gain.toFixed(2)}dB,${GATE}`,
    '-ac',
    '1',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '48k',
    mp3,
  );
}

/** Segundos de un WAV mono de 16 bits a 24 kHz, que es lo que devuelve el servidor. */
const secondsOf = (wav: Buffer) => (wav.length - 44) / 2 / 24_000;

/** Entre 7 y 25 letras por segundo, con margen para las pausas de los textos cortos. */
const isPlausible = (text: string, seconds: number) =>
  seconds > text.length / 25 && seconds < text.length / 7 + 2;

const firstSeed = Number(options.seed);
if (!Number.isInteger(firstSeed) || firstSeed < 0) fail('--seed debe ser un número entero.');
const seeds = Array.from({ length: ATTEMPTS }, (_, index) => firstSeed + index);

const requested = options.lang ? LANGUAGES.filter((language) => language === options.lang) : LANGUAGES;
if (requested.length === 0) fail(`--lang debe ser uno de estos: ${LANGUAGES.join(', ')}.`);
const languages = requested.filter((language) => {
  const hasVoice = ['wav', 'txt'].every((type) =>
    existsSync(join(ROOT, `scripts/voice/${language}.${type}`)),
  );
  if (!hasVoice) console.log(`${language}: se salta, porque aún no tiene su voz en scripts/voice/.`);
  return hasVoice;
});

const pending = languages.flatMap((language) => {
  const folder = join(ROOT, 'public/audio', language);
  const narrations = selectNarrations(language);
  const missing = narrations
    .map(({ key, text }) => ({ language, key, text, file: join(folder, `${key}.mp3`) }))
    .filter(({ file }) => !existsSync(file));
  console.log(`${language}: ${narrations.length} textos, faltan ${missing.length} audios.`);
  return missing;
});

if (options['dry-run']) {
  for (const { language, key } of pending) console.log(`${language}/${key}`);
} else if (pending.length > 0) {
  const temporary = mkdtempSync(join(tmpdir(), 'mana-audio-'));
  const failures: string[] = [];
  let speech = 0;
  let bytes = 0;
  const server = await startVoice();
  let closed = false;
  server.on('exit', () => (closed = true));
  const start = Date.now();
  for (const [index, { language, key, text, file }] of pending.entries()) {
    const input = toSpokenText(text, language);
    try {
      let wav: Buffer | undefined;
      for (const seed of seeds) {
        const candidate = await post('/v1/audio/speech', {
          input,
          voice: language,
          language: TTS_LANGUAGES[language],
          response_format: 'wav',
          seed,
        });
        if (isPlausible(input, secondsOf(candidate))) {
          wav = candidate;
          break;
        }
        console.log(
          `  ${key}: ${secondsOf(candidate).toFixed(1)} s no cuadran con el texto (semilla ${seed}).`,
        );
      }
      if (!wav) throw new Error('ninguna semilla dio una duración razonable');
      const wavFile = join(temporary, `${key}.wav`);
      writeFileSync(wavFile, wav);
      mkdirSync(join(file, '..'), { recursive: true });
      // Con otro nombre hasta que esté completo: si se interrumpe, no queda un audio a medias que parezca bueno.
      const partial = file.replace(/\.mp3$/, '.partial.mp3');
      convert(wavFile, partial);
      renameSync(partial, file);
      speech += secondsOf(wav);
      bytes += statSync(file).size;
      console.log(`[${index + 1}/${pending.length}] ${language}/${key} ${secondsOf(wav).toFixed(1)} s`);
    } catch (error) {
      // Sin servidor fallarían también todos los que quedan. Casi siempre es falta de memoria.
      await new Promise((done) => setTimeout(done, 1000));
      if (closed) {
        rmSync(temporary, { recursive: true, force: true });
        fail(
          `El servidor de voz se cerró en ${language}/${key}, quizá por falta de memoria. Cierra programas y repite el comando: seguirá con lo que falte.`,
        );
      }
      failures.push(`${language}/${key}: ${error instanceof Error ? error.message : error}`);
    }
  }
  rmSync(temporary, { recursive: true, force: true });
  const elapsed = (Date.now() - start) / 1000;
  console.log(
    `${pending.length - failures.length} audios: ${(bytes / 1024 / 1024).toFixed(2)} MB y ${speech.toFixed(0)} s de voz, generados en ${elapsed.toFixed(0)} s.`,
  );
  if (failures.length > 0) fail(`No se pudieron generar ${failures.length}:\n- ${failures.join('\n- ')}`);
  process.exit(0);
}
