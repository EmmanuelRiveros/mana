import { Check } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { getRouteProgress } from '../../lib/routes';
import type { Route, Testament, Unit } from '../../types/lesson';
import { Modal } from '../layout/Modal';

/** En el orden de la Biblia. */
const TESTAMENTS: Testament[] = ['old', 'new'];

interface RouteSheetProps {
  routes: Route[];
  units: Unit[];
  currentId: string;
  completedIds: string[];
  onChoose: (routeId: string) => void;
  onClose: () => void;
}

/** Los libros, agrupados por Testamento y con lo que se lleva completado de cada uno. Tocar uno lo abre y cierra el panel. */
export function RouteSheet({ routes, units, currentId, completedIds, onChoose, onClose }: RouteSheetProps) {
  const t = useMessages();
  const currentRef = useRef<HTMLButtonElement>(null);

  // El panel ya está abierto aquí. Con el foco en el libro actual, una lista larga se abre a su altura.
  useLayoutEffect(() => currentRef.current?.focus(), []);

  return (
    <Modal title={t.map.routes} onClose={onClose}>
      {TESTAMENTS.map((testament) => {
        const books = routes.filter((route) => route.testament === testament);
        if (books.length === 0) return null;
        const headingId = `testament-${testament}`;
        return (
          <section key={testament}>
            <h3 id={headingId} className="px-3 text-sm font-bold text-stone-600">
              {t.map.testaments[testament]}
            </h3>
            <ul aria-labelledby={headingId} className="mt-1 space-y-1">
              {books.map((route) => {
                const { done, total } = getRouteProgress(route, units, completedIds);
                const isCurrent = route.id === currentId;
                return (
                  <li key={route.id}>
                    <button
                      ref={isCurrent ? currentRef : undefined}
                      type="button"
                      aria-current={isCurrent || undefined}
                      onClick={() => onChoose(route.id)}
                      className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left active:bg-stone-200 aria-[current]:bg-amber-100 aria-[current]:text-amber-950"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <span className="text-lg leading-tight font-bold wrap-anywhere">{route.title}</span>{' '}
                          <span className="text-sm">{t.map.routeProgress(done, total)}</span>
                        </span>
                        <span
                          aria-hidden
                          className="mt-1.5 block h-2 overflow-hidden rounded-full bg-stone-300"
                        >
                          <span
                            className="block h-full rounded-full bg-emerald-600"
                            style={{ width: `${(done / total) * 100}%` }}
                          />
                        </span>
                      </span>
                      <Check aria-hidden className={`size-5 shrink-0 ${isCurrent ? '' : 'invisible'}`} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </Modal>
  );
}
