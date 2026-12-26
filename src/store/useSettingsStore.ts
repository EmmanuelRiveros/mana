import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Language } from '../i18n';

interface Settings {
  /** El elegido en Ajustes, o null para seguir el del dispositivo. */
  language: Language | null;
  soundOn: boolean;
  /** Leer en voz alta cada intro y cada ejercicio al llegar a ellos. */
  autoRead: boolean;
  /** La ruta elegida en Aprender, o null si aún no se ha elegido. */
  routeId: string | null;
  setLanguage: (language: Language) => void;
  toggleSound: () => void;
  toggleAutoRead: () => void;
  setRoute: (routeId: string) => void;
}

/** Preferencias guardadas en el dispositivo, aparte del progreso. */
export const useSettingsStore = create<Settings>()(
  persist(
    (set) => ({
      language: null,
      soundOn: true,
      autoRead: false,
      routeId: null,
      setLanguage: (language) => set({ language }),
      toggleSound: () => set((state) => ({ soundOn: !state.soundOn })),
      toggleAutoRead: () => set((state) => ({ autoRead: !state.autoRead })),
      setRoute: (routeId) => set({ routeId }),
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
