import { CalendarCheck, Flag, Flame, Footprints, Sun, Waves, type LucideIcon } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import type { AchievementStatus } from '../../lib/achievements';
import type { AchievementIcon } from '../../types/achievement';

const ICONS: Record<AchievementIcon, LucideIcon> = {
  footprints: Footprints,
  waves: Waves,
  flag: Flag,
  flame: Flame,
  calendar: CalendarCheck,
  sun: Sun,
};

export function AchievementMedal({ status }: { status: AchievementStatus }) {
  const { achievement, current, goal, unlocked } = status;
  const Icon = ICONS[achievement.icon];
  const t = useMessages();
  return (
    <li
      className={`flex flex-col items-center rounded-2xl border-2 p-3 text-center ${unlocked ? 'border-amber-300 bg-amber-50' : 'border-stone-200 bg-white'}`}
    >
      <span
        aria-hidden
        className={`grid size-14 place-items-center rounded-full border-b-4 ${unlocked ? 'border-amber-600 bg-amber-400 text-amber-950' : 'border-stone-300 bg-stone-200 text-stone-500'}`}
      >
        <Icon className="size-7" />
      </span>
      <span className="mt-2 leading-tight font-bold">{achievement.title}</span>
      <span className="mt-1 text-sm leading-snug text-stone-600">{achievement.description}</span>
      <span className={`mt-auto pt-2 text-sm font-bold ${unlocked ? 'text-amber-900' : 'text-stone-600'}`}>
        {unlocked ? t.profile.unlocked : t.countOf(current, goal)}
      </span>
    </li>
  );
}
