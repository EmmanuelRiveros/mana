import { BookOpen, Check, Lock } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import type { LessonStatus } from '../../lib/progress';
import type { UnitTheme } from '../../lib/unitThemes';
import type { Lesson } from '../../types/lesson';

const ICONS = { locked: Lock, available: BookOpen, completed: Check };

interface LessonNodeProps {
  lesson: Lesson;
  status: LessonStatus;
  theme: UnitTheme;
  onOpen: () => void;
}

export function LessonNode({ lesson, status, theme, onOpen }: LessonNodeProps) {
  const Icon = ICONS[status];
  const t = useMessages();
  const nodeClass = {
    locked: 'border-stone-300 bg-stone-200 text-stone-500',
    available: theme.node,
    completed: 'border-amber-600 bg-amber-400 text-amber-950',
  }[status];
  const labelClass = { locked: 'text-stone-500', available: theme.label, completed: 'text-stone-600' }[
    status
  ];

  return (
    <button
      type="button"
      disabled={status === 'locked'}
      onClick={onOpen}
      className="group flex w-full flex-col items-center text-center"
    >
      {/* El fondo del círculo y del texto tapa el camino punteado que pasa por detrás. */}
      <span className="relative grid size-24 place-items-center bg-cream">
        {status === 'available' && (
          <span
            aria-hidden
            className={`absolute inset-0 animate-halo rounded-full motion-reduce:animate-none ${theme.halo}`}
          />
        )}
        <span
          className={`relative grid size-20 place-items-center rounded-full border-b-8 group-enabled:group-active:translate-y-0.5 group-enabled:group-active:border-b-6 ${nodeClass}`}
        >
          <Icon aria-hidden className="size-8" strokeWidth={status === 'completed' ? 4 : 2.25} />
        </span>
      </span>
      <span className="bg-cream px-2 pt-1 pb-1">
        <span className="block leading-tight font-bold">{lesson.title}</span>
        <span className={`mt-0.5 block text-sm font-bold ${labelClass}`}>{t.map.status[status]}</span>
      </span>
    </button>
  );
}
