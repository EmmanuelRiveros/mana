import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Language } from '../i18n';

interface Settings {
  /** El elegido en Ajustes, o null para seguir el del dispositivo. */
  language: Language | null;
  soundOn: boolean;
  setLanguage: (language: Language) => void;
  toggleSound: () => void;
}

/** Preferencias guardadas en el dispositivo, aparte del progreso. */
export const useSettingsStore = create<Settings>()(
  persist(
    (set) => ({
      language: null,
      soundOn: true,
      setLanguage: (language) => set({ language }),
      toggleSound: () => set((state) => ({ soundOn: !state.soundOn })),
    }),
    {
      name: 'mana-settings',
      version: 2,
      // La versión 1 guardaba español aunque nadie lo hubiera elegido: en ese caso se sigue el dispositivo.
      migrate: (saved) => {
        const old = saved as Partial<Settings>;
        return { ...old, language: old.language === 'en' ? 'en' : null } as Settings;
      },
    },
  ),
);
