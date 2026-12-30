import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { getRouteProgress } from '../../lib/routes';
import type { Route, Unit } from '../../types/lesson';
import { RouteSheet } from './RouteSheet';

interface RoutePickerProps {
  routes: Route[];
  units: Unit[];
  current: Route;
  completedIds: string[];
  onChange: (routeId: string) => void;
}

/** Botón con el libro abierto y su avance. Al tocarlo se elige otro, y ocupa lo mismo haya los libros que haya. */
export function RoutePicker({ routes, units, current, completedIds, onChange }: RoutePickerProps) {
  const t = useMessages();
  const [open, setOpen] = useState(false);
  const { done, total } = getRouteProgress(current, units, completedIds);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border-2 border-b-4 border-stone-300 bg-white px-4 py-2 text-left active:bg-stone-100"
      >
        <span className="min-w-0 text-xl leading-tight wrap-anywhere">
          <span className="sr-only">{t.map.changeRoute}: </span>
          <span className="font-bold">{current.title}</span>
          <span aria-hidden className="whitespace-nowrap text-stone-600 tabular-nums">
            {' '}
            · {done}/{total}
          </span>
          <span className="sr-only">. {t.map.routeProgress(done, total)}</span>
        </span>
        <ChevronDown aria-hidden className="size-6 shrink-0 text-stone-700" />
      </button>
      {open && (
        <RouteSheet
          routes={routes}
          units={units}
          currentId={current.id}
          completedIds={completedIds}
          onChoose={(routeId) => {
            onChange(routeId);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
