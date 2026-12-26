import { BookCheck, Flame, Star, Trophy, type LucideIcon } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';

interface StatsGridProps {
  streak: number;
  bestStreak: number;
  xp: number;
  completedLessons: number;
  totalLessons: number;
}

export function StatsGrid({ streak, bestStreak, xp, completedLessons, totalLessons }: StatsGridProps) {
  const t = useMessages();
  return (
    <dl className="grid grid-cols-2 gap-3">
      <Stat
        icon={Flame}
        iconClass={streak > 0 ? 'fill-orange-500 text-orange-600' : 'fill-stone-300 text-stone-400'}
        label={t.profile.streak}
        value={t.days(streak)}
      />
      <Stat
        icon={Trophy}
        iconClass="text-amber-700"
        label={t.profile.bestStreak}
        value={t.days(bestStreak)}
      />
      <Stat icon={Star} iconClass="fill-amber-400 text-amber-600" label={t.profile.xp} value={String(xp)} />
      <Stat
        icon={BookCheck}
        iconClass="text-emerald-700"
        label={t.profile.lessons}
        value={t.countOf(completedLessons, totalLessons)}
      />
    </dl>
  );
}

interface StatProps {
  icon: LucideIcon;
  iconClass: string;
  label: string;
  value: string;
}

function Stat({ icon: Icon, iconClass, label, value }: StatProps) {
  return (
    <div className="rounded-2xl border-2 border-stone-200 bg-white p-4">
      <dt className="flex items-center gap-2 text-sm text-stone-600">
        <Icon aria-hidden className={`size-5 shrink-0 ${iconClass}`} />
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-bold">{value}</dd>
    </div>
  );
}
