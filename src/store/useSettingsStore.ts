import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CONTENT } from '../data';
import type { Language } from '../i18n';
import { migrateChosenRoute } from '../lib/routes';
import { useProgressStore } from './useProgressStore';

/** Velocidades de la lectura en voz alta: 1 es la normal. */
export const SPEECH_RATES = [0.85, 1, 1.25] as const;
export type SpeechRate = (typeof SPEECH_RATES)[number];

/** Tamaños de letra del panel de lectura, en rem: de 18 a 27 px con la letra normal del dispositivo. */
export const READING_SIZES = [1.125, 1.3125, 1.5, 1.6875] as const;
export type ReadingSize = (typeof READING_SIZES)[number];

interface Settings {
  /** El elegido en Ajustes, o null para seguir el del dispositivo. */
  language: Language | null;
  soundOn: boolean;
  /** Leer en voz alta cada intro, cada ejercicio y cada explicación. Encendida hasta que alguien la apague. */
  autoRead: boolean;
  speechRate: SpeechRate;
  readingSize: ReadingSize;
  /** La ruta elegida en Aprender, o null si aún no se ha elegido. */
  routeId: string | null;
  /** La guía rápida de Aprender ya se cerró una vez: no vuelve a salir sola. */
  guideSeen: boolean;
  setLanguage: (language: Language) => void;
  toggleSound: () => void;
  toggleAutoRead: () => void;
  setSpeechRate: (speechRate: SpeechRate) => void;
  setReadingSize: (readingSize: ReadingSize) => void;
  /** Con null se vuelve a abrir la de la última lección. */
  setRoute: (routeId: string | null) => void;
  markGuideSeen: () => void;
}

/** Preferencias guardadas en el dispositivo, aparte del progreso. */
export const useSettingsStore = create<Settings>()(
  persist(
    (set) => ({
      language: null,
      soundOn: true,
      autoRead: true,
      speechRate: 1,
      readingSize: READING_SIZES[0],
      routeId: null,
      guideSeen: false,
      setLanguage: (language) => set({ language }),
      toggleSound: () => set((state) => ({ soundOn: !state.soundOn })),
      toggleAutoRead: () => set((state) => ({ autoRead: !state.autoRead })),
      setSpeechRate: (speechRate) => set({ speechRate }),
      setReadingSize: (readingSize) => set({ readingSize }),
      setRoute: (routeId) => set({ routeId }),
      markGuideSeen: () => set({ guideSeen: true }),
    }),
    {
      name: 'mana-settings',
      version: 3,
      // Lo guardado manda sobre los valores de arriba, que solo valen para lo que falte. Ej. `autoRead: false` se respeta.
      migrate: (saved, version) => {
        const old = saved as Partial<Settings>;
        const { routes, units } = CONTENT.es;
        return {
          ...old,
          // La versión 1 guardaba español aunque nadie lo hubiera elegido: en ese caso se sigue el dispositivo.
          ...(version < 2 && { language: old.language === 'en' ? 'en' : null }),
          // Hasta la versión 2 había rutas con varios libros.
          routeId: migrateChosenRoute(routes, units, old.routeId ?? null, useProgressStore.getState()),
        } as Settings;
      },
    },
  ),
);
