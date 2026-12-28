import { useMessages } from '../../hooks/useLanguage';
import { getContinueKind, getDoneCount, type ContinueTarget } from '../../lib/continueLesson';
import { Button } from '../layout/Button';

interface ContinueBarProps {
  target: ContinueTarget;
  onOpen: () => void;
}

/** Botón principal de Aprender, siempre a la vista: empieza la primera lección, sigue la que está a medias o abre la siguiente. */
export function ContinueBar({ target, onOpen }: ContinueBarProps) {
  const { route, lesson, point } = target;
  const t = useMessages();
  const total = lesson.exercises.length;
  const done = point && getDoneCount(point);
  const title = t.continueBar[getContinueKind(target)];
  return (
    <div className="px-5 py-2 short:py-1">
      <Button
        data-continue
        onClick={onOpen}
        aria-label={t.continueBar.label(
          title,
          lesson.title,
          route.title,
          done === null ? null : t.continueBar.progress(done, total),
        )}
        className="flex min-h-13 flex-col items-center justify-center py-1.5! leading-tight wrap-anywhere short:flex-row short:gap-3"
      >
        <span>{title}</span>
        <span className="text-sm font-medium">
          {lesson.title}
          {done !== null && (
            <span className="whitespace-nowrap tabular-nums">
              {' '}
              · {done}/{total}
            </span>
          )}
        </span>
      </Button>
    </div>
  );
}
