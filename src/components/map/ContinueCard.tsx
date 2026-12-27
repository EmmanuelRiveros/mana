import { Play } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { getDoneCount, type ContinueTarget } from '../../lib/continueLesson';

interface ContinueCardProps {
  target: ContinueTarget;
  onOpen: () => void;
}

/** Atajo para seguir con la última lección, o con la siguiente, sin buscarla en el mapa. */
export function ContinueCard({ target: { route, lesson, point }, onOpen }: ContinueCardProps) {
  const t = useMessages();
  const total = lesson.exercises.length;
  const done = point && getDoneCount(point);
  return (
    <button
      type="button"
      data-continue
      onClick={onOpen}
      aria-label={t.continueCard.label(
        lesson.title,
        route.title,
        done === null ? null : t.continueCard.progress(done, total),
      )}
      className="flex w-full items-center gap-3 rounded-2xl border-2 border-b-4 border-stone-200 bg-white px-4 py-2.5 text-left active:mb-0.5 active:translate-y-0.5 active:border-b-2"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber-400 text-amber-950">
        <Play aria-hidden className="ml-0.5 size-5 fill-current" />
      </span>
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="flex items-center justify-between gap-3 text-sm font-bold text-amber-800">
          {t.continueCard.title}
          {done !== null && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 text-amber-900 tabular-nums">
              {done}/{total}
            </span>
          )}
        </span>
        <span className="block leading-tight font-bold">{lesson.title}</span>
        <span className="mt-0.5 block text-sm leading-tight text-stone-600">{route.title}</span>
      </span>
    </button>
  );
}
