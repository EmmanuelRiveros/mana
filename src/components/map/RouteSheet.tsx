import { Check } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { getRouteProgress } from '../../lib/routes';
import type { Route, Unit } from '../../types/lesson';
import { Modal } from '../layout/Modal';

interface RouteSheetProps {
  routes: Route[];
  units: Unit[];
  currentId: string;
  completedIds: string[];
  onChoose: (routeId: string) => void;
  onClose: () => void;
}

/** Lista de todas las rutas, con lo que se lleva completado de cada una. Tocar una la abre y cierra el panel. */
export function RouteSheet({ routes, units, currentId, completedIds, onChoose, onClose }: RouteSheetProps) {
  const t = useMessages();
  const currentRef = useRef<HTMLButtonElement>(null);

  // El panel ya está abierto aquí. Con el foco en la ruta actual, una lista larga se abre a su altura.
  useLayoutEffect(() => currentRef.current?.focus(), []);

  return (
    <Modal title={t.map.routes} onClose={onClose}>
      <ul className="space-y-1">
        {routes.map((route) => {
          const { done, total } = getRouteProgress(route, units, completedIds);
          const isCurrent = route.id === currentId;
          return (
            <li key={route.id}>
              <button
                ref={isCurrent ? currentRef : undefined}
                type="button"
                aria-current={isCurrent || undefined}
                onClick={() => onChoose(route.id)}
                className="flex min-h-14 w-full items-center gap-3 px-3 py-2.5 text-left active:bg-stone-200 aria-[current]:bg-amber-100 aria-[current]:text-amber-950"
              >
                <span className="min-w-0 flex-1">
                  <span className="block leading-tight font-bold wrap-anywhere">{route.title}</span>
                  <span className="mt-0.5 block text-sm">{t.map.routeProgress(done, total)}</span>
                </span>
                {isCurrent && <Check aria-hidden className="size-5 shrink-0" />}
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
