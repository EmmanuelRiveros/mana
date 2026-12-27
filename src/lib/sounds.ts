/** Sonidos cortos generados con Web Audio, sin archivos. */

export type SoundName = 'correct' | 'almost' | 'wrong' | 'finish';

interface Note {
  frequency: number;
  /** Segundos desde el comienzo del sonido. */
  start: number;
  duration: number;
}

const SOUNDS: Record<SoundName, { type: OscillatorType; volume: number; notes: Note[] }> = {
  // «Ding»: mi y la agudos, casi juntos.
  correct: {
    type: 'sine',
    volume: 0.2,
    notes: [
      { frequency: 659, start: 0, duration: 0.12 },
      { frequency: 880, start: 0.08, duration: 0.3 },
    ],
  },
  // Dos notas medias que suben despacio, más bajas y suaves que el acierto.
  almost: {
    type: 'sine',
    volume: 0.14,
    notes: [
      { frequency: 392, start: 0, duration: 0.2 },
      { frequency: 494, start: 0.15, duration: 0.35 },
    ],
  },
  // Dos notas graves que bajan, sin aspereza.
  wrong: {
    type: 'sine',
    volume: 0.18,
    notes: [
      { frequency: 262, start: 0, duration: 0.16 },
      { frequency: 208, start: 0.12, duration: 0.28 },
    ],
  },
  // Fanfarria: arpegio de do mayor que termina en la octava.
  finish: {
    type: 'triangle',
    volume: 0.2,
    notes: [
      { frequency: 523, start: 0, duration: 0.14 },
      { frequency: 659, start: 0.11, duration: 0.14 },
      { frequency: 784, start: 0.22, duration: 0.14 },
      { frequency: 1047, start: 0.33, duration: 0.5 },
    ],
  },
};

/** Programa las notas de un sonido en `context`, a partir de su hora actual. */
export function scheduleSound(context: BaseAudioContext, name: SoundName) {
  const { type, volume, notes } = SOUNDS[name];
  for (const { frequency, start, duration } of notes) {
    const from = context.currentTime + start;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    // Subida y bajada suaves: sin ellas se oye un chasquido al empezar y al terminar.
    gain.gain.setValueAtTime(0, from);
    gain.gain.linearRampToValueAtTime(volume, from + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, from + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(from);
    oscillator.stop(from + duration);
  }
}

let context: AudioContext | undefined;

/** Debe llamarse desde un toque o un clic: los navegadores no dejan sonar nada antes. */
export function playSound(name: SoundName) {
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') void context.resume();
    scheduleSound(context, name);
  } catch {
    // Sin audio disponible la lección sigue igual, en silencio.
  }
}
