import { useMessages } from '../../hooks/useLanguage';
import type { UnitTheme } from '../../lib/unitThemes';
import type { Unit } from '../../types/lesson';

interface UnitHeaderProps {
  unit: Unit;
  completedCount: number;
  theme: UnitTheme;
}

export function UnitHeader({ unit, completedCount, theme }: UnitHeaderProps) {
  const t = useMessages();
  return (
    <div className={`rounded-2xl border-b-4 p-4 text-white ${theme.header}`}>
      <h2 className="text-xl font-bold">{unit.title}</h2>
      <p className="mt-1">{unit.description}</p>
      <p className="mt-3 text-sm font-bold">{t.map.unitProgress(completedCount, unit.lessons.length)}</p>
    </div>
  );
}
