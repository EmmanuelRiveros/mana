export type AchievementIcon = 'footprints' | 'waves' | 'flag' | 'flame' | 'calendar' | 'sun';

/** Qué hay que alcanzar para ganar la medalla. */
export type AchievementRule =
  | { type: 'lessons'; goal: number } // Lecciones completadas
  | { type: 'unit'; unitId: string } // Todas las lecciones de una unidad
  | { type: 'best_streak'; goal: number } // Días seguidos, en la mejor racha
  | { type: 'daily_verses'; goal: number }; // Versículos del día distintos

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: AchievementIcon;
  rule: AchievementRule;
}
