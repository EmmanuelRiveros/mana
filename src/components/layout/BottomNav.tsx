import { BookOpenText, Compass, Map, UserRound, type LucideIcon } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';

export type Tab = 'learn' | 'verses' | 'explore' | 'profile';

const TABS: { id: Tab; icon: LucideIcon }[] = [
  { id: 'learn', icon: Map },
  { id: 'verses', icon: BookOpenText },
  { id: 'explore', icon: Compass },
  { id: 'profile', icon: UserRound },
];

interface BottomNavProps {
  current: Tab;
  onChange: (tab: Tab) => void;
}

export function BottomNav({ current, onChange }: BottomNavProps) {
  const t = useMessages();
  return (
    <nav aria-label={t.nav.label} className="border-t border-stone-200">
      <ul className="flex gap-1 px-1.5 pt-1.5 pb-safe-1.5">
        {TABS.map(({ id, icon: Icon }) => {
          const active = id === current;
          return (
            <li key={id} className="min-w-0 flex-1">
              <button
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onChange(id)}
                // Con 4 pestañas, la letra grande del teléfono crece solo hasta donde caben los nombres enteros.
                className={`flex w-full flex-col items-center gap-0.5 py-1.5 text-[min(0.875rem,4.2vw)] leading-normal font-bold active:translate-y-0.5 ${active ? 'bg-amber-100 text-amber-900' : 'text-stone-600 hover:bg-stone-100'}`}
              >
                <Icon aria-hidden className="size-6" />
                {t.nav[id]}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
