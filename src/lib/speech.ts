import type { Language } from '../i18n';
import { useSettingsStore } from '../store/useSettingsStore';

/** Lectura en voz alta: el audio grabado si existe y, si no, la voz del dispositivo. Solo suena uno a la vez. */

const VOICE_LANGUAGES: Record<Language, string> = { es: 'es-MX', en: 'en-US', pt: 'pt-BR' };

/** Un instante de silencio. */
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

interface Reading {
  key: string;
  /** Avisa de cómo terminó: true si se leyó entero. */
  finish: (completed: boolean) => void;
  /** Suelta el audio que se cargó en memoria. */
  release?: () => void;
  /** Se guarda aquí porque Chrome puede descartarla a medias y no avisar del final. */
  utterance?: SpeechSynthesisUtterance;
}

let current: Reading | null = null;
/** Siempre el mismo reproductor: Safari solo deja sonar sin un toque al que ya sonó con uno. */
let player: HTMLAudioElement | undefined;
/** Si el navegador ya dejó sonar al reproductor. Hasta entonces se le pide permiso en cada toque. */
let unlocked = false;
/** Audios que no están publicados, para no volver a pedirlos. */
const missing = new Set<string>();
const listeners = new Set<() => void>();

/** La velocidad elegida en Ajustes, igual para el audio grabado y la voz del dispositivo. */
const getRate = () => useSettingsStore.getState().speechRate;

function setCurrent(next: Reading | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

/** Para `useSyncExternalStore`: avisa al empezar y al terminar cada lectura. */
export function subscribeToSpeech(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Clave de lo que se está leyendo, o null. */
export const getSpeakingKey = () => current?.key ?? null;

/**
 * Los permisos para sonar se consiguen dentro del toque; el audio llega después de descargarlo, o tras una pausa. Si
 * el navegador no lo permite, no pasa nada: el siguiente toque lo intenta otra vez.
 */
export function unlockSpeech() {
  if (unlocked) return;
  player ??= new Audio();
  player.src = SILENCE;
  player.play().then(
    () => (unlocked = true),
    () => {},
  );
  window.speechSynthesis?.speak(new SpeechSynthesisUtterance(''));
}

/** El archivo entero, y no por partes como lo pediría <audio>: así el service worker puede guardarlo. */
async function loadAudio(url: string): Promise<Blob | null> {
  if (missing.has(url)) return null;
  try {
    const response = await fetch(url);
    // Algunos servidores contestan con la página principal cuando el archivo no existe.
    if (response.ok && response.headers.get('content-type')?.startsWith('audio/'))
      return await response.blob();
    missing.add(url);
  } catch {
    // Sin conexión y sin guardar: puede estar disponible más tarde.
  }
  return null;
}

/** Devuelve false si el archivo no se puede reproducir. */
async function playBlob(blob: Blob, reading: Reading): Promise<boolean> {
  const audio = player!;
  const url = URL.createObjectURL(blob);
  reading.release = () => {
    // Primero lo suelta el reproductor: si aún lo estuviera cargando, el navegador anotaría un error en la consola.
    if (audio.src === url) {
      audio.removeAttribute('src');
      audio.load();
    }
    URL.revokeObjectURL(url);
  };
  audio.onended = () => reading.finish(true);
  audio.src = url;
  // Después de `src`: al cargar otro audio, el navegador vuelve a la velocidad normal.
  audio.playbackRate = getRate();
  // Más lenta o más rápida, pero con el mismo tono de voz.
  audio.preservesPitch = true;
  try {
    await audio.play();
    return true;
  } catch (error) {
    // Al detenerlo también falla, y eso no es un problema del archivo.
    if (current !== reading) return true;
    // El navegador no deja sonar nada sin un toque: la voz del dispositivo tampoco podría.
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      reading.finish(false);
      return true;
    }
    reading.release();
    return false;
  }
}

function speakWithDevice(text: string, lang: Language, reading: Reading) {
  if (!('speechSynthesis' in window)) return reading.finish(false);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = VOICE_LANGUAGES[lang];
  utterance.rate = getRate();
  utterance.onend = () => reading.finish(true);
  utterance.onerror = () => reading.finish(false);
  reading.utterance = utterance;
  window.speechSynthesis.speak(utterance);
}

/**
 * Detiene lo que esté sonando y lee `text`. La promesa se cumple al terminar: true si se leyó entero y false si se
 * detuvo o no se pudo. La primera vez debe llamarse desde un toque o un clic.
 */
export function speak(audioKey: string, text: string, lang: Language): Promise<boolean> {
  stopSpeaking();
  unlockSpeech();
  return new Promise((resolve) => {
    const reading: Reading = {
      key: audioKey,
      finish: (completed) => {
        reading.release?.();
        reading.release = undefined;
        if (current === reading) setCurrent(null);
        resolve(completed);
      },
    };
    setCurrent(reading);
    void (async () => {
      const url = `${import.meta.env.BASE_URL}audio/${lang}/${audioKey}.mp3`;
      // Sin esperas si ya se sabe que falta: la voz del dispositivo empieza dentro del mismo toque.
      const blob = missing.has(url) ? null : await loadAudio(url);
      if (current !== reading) return;
      if (blob && (await playBlob(blob, reading))) return;
      if (current === reading) speakWithDevice(text, lang, reading);
    })();
  });
}

/** Detiene la lectura, si hay alguna. */
export function stopSpeaking() {
  const reading = current;
  if (!reading) return;
  setCurrent(null);
  player?.pause();
  window.speechSynthesis?.cancel();
  reading.finish(false);
}
