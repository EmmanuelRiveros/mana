import type { Achievement, AchievementRule } from '../types/achievement';
import type { Unit } from '../types/lesson';
import type { Progress } from './progress';

export interface AchievementStatus {
  achievement: Achievement;
  /** Avance hacia la meta. Nunca la supera. */
  current: number;
  goal: number;
  unlocked: boolean;
}

function measure(rule: AchievementRule, progress: Progress, units: Unit[]): { value: number; goal: number } {
  switch (rule.type) {
    case 'lessons':
      return { value: progress.completedLessonIds.length, goal: rule.goal };
    case 'best_streak':
      return { value: progress.bestStreak, goal: rule.goal };
    case 'daily_verses':
      return { value: progress.completedVerseIds.length, goal: rule.goal };
    case 'unit': {
      const lessons = units.find((unit) => unit.id === rule.unitId)?.lessons ?? [];
      const done = lessons.filter((lesson) => progress.completedLessonIds.includes(lesson.id));
      return { value: done.length, goal: lessons.length };
    }
  }
}

/** Las medallas no se guardan: se calculan con el progreso, así que se ganan solas al llegar a la meta. */
export function getAchievements(
  achievements: Achievement[],
  progress: Progress,
  units: Unit[],
): AchievementStatus[] {
  return achievements.map((achievement) => {
    const { value, goal } = measure(achievement.rule, progress, units);
    return { achievement, current: Math.min(value, goal), goal, unlocked: goal > 0 && value >= goal };
  });
}
