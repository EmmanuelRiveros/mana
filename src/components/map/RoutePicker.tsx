import { useMessages } from '../../hooks/useLanguage';
import { getRouteUnits } from '../../lib/routes';
import type { Route, Unit } from '../../types/lesson';

interface RoutePickerProps {
  routes: Route[];
  units: Unit[];
  currentId: string;
  completedIds: string[];
  onChange: (routeId: string) => void;
}

/** Elige qué ruta se ve en el mapa, con lo que se lleva completado de cada una. */
export function RoutePicker({ routes, units, currentId, completedIds, onChange }: RoutePickerProps) {
  const t = useMessages();
  return (
    <fieldset>
      <legend className="sr-only">{t.map.routes}</legend>
      <div className="grid grid-cols-2 gap-2">
        {routes.map((route) => {
          const lessons = getRouteUnits(route, units).flatMap((unit) => unit.lessons);
          const done = lessons.filter((lesson) => completedIds.includes(lesson.id)).length;
          return (
            <label
              key={route.id}
              className="relative flex cursor-pointer flex-col justify-between gap-1 rounded-2xl border-2 border-b-4 border-stone-300 bg-white px-3 py-2.5 text-stone-600 has-checked:border-amber-500 has-checked:bg-amber-100 has-checked:text-amber-950 has-focus-visible:ring-2 has-focus-visible:ring-amber-500"
            >
              <input
                type="radio"
                name="route"
                value={route.id}
                checked={route.id === currentId}
                onChange={() => onChange(route.id)}
                className="sr-only"
              />
              <span className="leading-tight font-bold">{route.title}</span>
              <span className="text-sm">{t.map.routeProgress(done, lessons.length)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
