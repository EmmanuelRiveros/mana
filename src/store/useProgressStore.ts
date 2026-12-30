import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CONTENT } from '../data';
import {
  finishLesson,
  INITIAL_LAST_LESSON,
  type InProgressLesson,
  type LastLesson,
} from '../lib/continueLesson';
import { migrateProgress, PROGRESS_VERSION } from '../lib/migrateProgress';
import * as rules from '../lib/progress';
import { updateLessonRoutes } from '../lib/routes';
import type { SavedProgress } from '../lib/progressFile';
import { INITIAL_PROFILE, type Profile } from '../types/profile';

interface ProgressActions {
  startLesson: (routeId: string, lessonId: string) => void;
  /** Guarda por dónde va una lección, para seguirla después. */
  saveInProgressLesson: (inProgressLesson: InProgressLesson) => void;
  completeLesson: (routeId: string, lessonId: string, xpReward: number) => void;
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
export const useProgressStore = create<rules.Progress & LastLesson & Profile & ProgressActions>()(
  persist(
    (set) => ({
      ...rules.INITIAL_PROGRESS,
      ...INITIAL_LAST_LESSON,
      ...INITIAL_PROFILE,
      startLesson: (lastRouteId, lastLessonId) => set({ lastRouteId, lastLessonId }),
      saveInProgressLesson: (inProgressLesson) => set({ inProgressLesson }),
      completeLesson: (routeId, lessonId, xpReward) =>
        set((state) => ({
          ...rules.completeLesson(state, lessonId, xpReward, new Date()),
          ...finishLesson(state, routeId, lessonId),
        })),
      completeDailyVerse: (verseId, dateKey) =>
        set((state) => rules.completeDailyVerse(state, verseId, dateKey, new Date())),
      completeHeartPractice: () => set((state) => rules.completeHeartPractice(state, new Date())),
      loseHeart: () => set((state) => rules.loseHeart(state, new Date())),
      updateProfile: ({ name, avatarId }) => set({ name, avatarId }),
      importProgress: (saved) => set(saved),
      resetProgress: () => set({ ...rules.INITIAL_PROGRESS, ...INITIAL_LAST_LESSON }),
    }),
    {
      name: 'mana-progress',
      version: PROGRESS_VERSION,
      migrate: (saved, version) => migrateProgress(saved, version),
      merge: (saved, state) => ({
        ...state,
        ...updateLessonRoutes(CONTENT.es.routes, CONTENT.es.units, (saved ?? {}) as Partial<typeof state>),
      }),
    },
  ),
);
