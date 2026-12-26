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

/** Título del mapa con la ruta abierta. Al tocarlo se elige otra, y ocupa lo mismo haya las rutas que haya. */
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
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left active:opacity-70"
      >
        <span className="min-w-0">
          <span className="sr-only">{t.map.changeRoute}: </span>
          <span className="block text-xl leading-tight font-bold wrap-anywhere">{current.title}</span>
          <span className="mt-0.5 block text-sm text-stone-600">{t.map.routeProgress(done, total)}</span>
        </span>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-stone-200 text-stone-700">
          <ChevronDown aria-hidden className="size-5" />
        </span>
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
