import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Language } from '../i18n';

/** Velocidades de la lectura en voz alta: 1 es la normal. */
export const SPEECH_RATES = [0.85, 1, 1.25] as const;
export type SpeechRate = (typeof SPEECH_RATES)[number];

interface Settings {
  /** El elegido en Ajustes, o null para seguir el del dispositivo. */
  language: Language | null;
  soundOn: boolean;
  /** Leer en voz alta cada intro, cada ejercicio y cada explicación. Encendida hasta que alguien la apague. */
  autoRead: boolean;
  speechRate: SpeechRate;
  /** La ruta elegida en Aprender, o null si aún no se ha elegido. */
  routeId: string | null;
  /** La guía rápida de Aprender ya se cerró una vez: no vuelve a salir sola. */
  guideSeen: boolean;
  setLanguage: (language: Language) => void;
  toggleSound: () => void;
  toggleAutoRead: () => void;
  setSpeechRate: (speechRate: SpeechRate) => void;
  setRoute: (routeId: string) => void;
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
      routeId: null,
      guideSeen: false,
      setLanguage: (language) => set({ language }),
      toggleSound: () => set((state) => ({ soundOn: !state.soundOn })),
      toggleAutoRead: () => set((state) => ({ autoRead: !state.autoRead })),
      setSpeechRate: (speechRate) => set({ speechRate }),
      setRoute: (routeId) => set({ routeId }),
      markGuideSeen: () => set({ guideSeen: true }),
    }),
    {
      name: 'mana-settings',
      version: 2,
      // Lo guardado manda sobre los valores de arriba, que solo valen para lo que falte. Ej. `autoRead: false` se respeta.
      // La versión 1 guardaba español aunque nadie lo hubiera elegido: en ese caso se sigue el dispositivo.
      migrate: (saved) => {
        const old = saved as Partial<Settings>;
        return { ...old, language: old.language === 'en' ? 'en' : null } as Settings;
      },
    },
  ),
);
