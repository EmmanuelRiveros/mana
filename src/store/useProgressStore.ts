import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { migrateProgress, PROGRESS_VERSION } from '../lib/migrateProgress';
import * as rules from '../lib/progress';
import type { SavedProgress } from '../lib/progressFile';
import { INITIAL_PROFILE, type Profile } from '../types/profile';

interface ProgressActions {
  completeLesson: (lessonId: string, xpReward: number) => void;
  completeDailyVerse: (verseId: string, dateKey: string) => void;
  completeHeartPractice: () => void;
  loseHeart: () => void;
  updateProfile: (profile: Profile) => void;
  /** Reemplaza todo el progreso. El nombre y el avatar, solo si vienen. */
  importProgress: (saved: SavedProgress) => void;
  /** Borra todo el progreso y conserva el nombre y el avatar. */
  resetProgress: () => void;
}

/**
 * Progreso y perfil guardados en el dispositivo. Las reglas están en `lib/progress.ts`; aquí solo se aplican y
 * se guardan.
 */
export const useProgressStore = create<rules.Progress & Profile & ProgressActions>()(
  persist(
    (set) => ({
      ...rules.INITIAL_PROGRESS,
      ...INITIAL_PROFILE,
      completeLesson: (lessonId, xpReward) =>
        set((state) => rules.completeLesson(state, lessonId, xpReward, new Date())),
      completeDailyVerse: (verseId, dateKey) =>
        set((state) => rules.completeDailyVerse(state, verseId, dateKey, new Date())),
      completeHeartPractice: () => set((state) => rules.completeHeartPractice(state, new Date())),
      loseHeart: () => set((state) => rules.loseHeart(state, new Date())),
      updateProfile: ({ name, avatarId }) => set({ name, avatarId }),
      importProgress: (saved) => set(saved),
      resetProgress: () => set(rules.INITIAL_PROGRESS),
    }),
    {
      name: 'mana-progress',
      version: PROGRESS_VERSION,
      migrate: (saved, version) => migrateProgress(saved, version),
    },
  ),
);
