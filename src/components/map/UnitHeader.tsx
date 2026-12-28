import { useMessages } from '../../hooks/useLanguage';
import type { UnitTheme } from '../../lib/unitThemes';
import type { Unit } from '../../types/lesson';

interface UnitHeaderProps {
  unit: Unit;
  completedCount: number;
  theme: UnitTheme;
}

/** Franja plana de lado a lado, sin bordes ni esquinas redondeadas: es un título, no algo que se toque. */
export function UnitHeader({ unit, completedCount, theme }: UnitHeaderProps) {
  const t = useMessages();
  const total = unit.lessons.length;
  return (
    <div className={`-mx-5 px-5 py-2.5 text-white ${theme.header}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="min-w-0 text-lg leading-tight font-bold wrap-anywhere">{unit.title}</h2>
        <p className="shrink-0 text-sm font-bold">
          <span aria-hidden>{t.countOf(completedCount, total)}</span>
          <span className="sr-only">{t.map.unitProgress(completedCount, total)}</span>
        </p>
      </div>
      <p className="mt-1 text-sm leading-snug">{unit.description}</p>
    </div>
  );
}
