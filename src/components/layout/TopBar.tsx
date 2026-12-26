import { Flame, Info, Star, type LucideIcon } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { Bump } from './Bump';
import { HeartStat } from './HeartStat';

interface TopBarProps {
  streak: number;
  studiedToday: boolean;
  xp: number;
  onOpenAbout: () => void;
  onPracticeHearts: () => void;
}

export function TopBar({ streak, studiedToday, xp, onOpenAbout, onPracticeHearts }: TopBarProps) {
  const t = useMessages();
  return (
    <header className="sticky top-0 z-10 border-b-2 border-stone-200 bg-cream">
      <div className="flex items-center justify-between py-2 pr-2 pl-5">
        <ul className="flex items-center gap-3 min-[360px]:gap-5">
          <li>
            <Stat
              icon={Flame}
              value={streak}
              label={t.hud.streak(streak, studiedToday)}
              iconClass={studiedToday ? 'fill-orange-500 text-orange-600' : 'fill-stone-300 text-stone-400'}
            />
          </li>
          <li>
            <HeartStat onPractice={onPracticeHearts} />
          </li>
          <li>
            <Stat icon={Star} value={xp} label={t.hud.xp(xp)} iconClass="fill-amber-400 text-amber-600" />
          </li>
        </ul>
        <button
          type="button"
          onClick={onOpenAbout}
          aria-label={t.settings.about}
          title={t.settings.about}
          className="grid size-11 place-items-center text-stone-500 hover:bg-stone-100"
        >
          <Info aria-hidden className="size-5" />
        </button>
      </div>
    </header>
  );
}

interface StatProps {
  icon: LucideIcon;
  value: number;
  label: string;
  iconClass: string;
}

function Stat({ icon: Icon, value, label, iconClass }: StatProps) {
  return (
    <div className="flex items-center gap-1.5 text-lg font-bold" title={label}>
      <Bump value={value}>
        <Icon aria-hidden className={`size-6 ${iconClass}`} />
      </Bump>
      <span aria-hidden>{value}</span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
