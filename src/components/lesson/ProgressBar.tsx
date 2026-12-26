import { useMessages } from '../../hooks/useLanguage';

interface ProgressBarProps {
  done: number;
  total: number;
}

export function ProgressBar({ done, total }: ProgressBarProps) {
  const t = useMessages();
  return (
    <div
      role="progressbar"
      aria-label={t.lesson.progress}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      className="h-4 flex-1 overflow-hidden rounded-full bg-stone-200"
    >
      <div
        className="h-full rounded-full bg-emerald-600 transition-[width] duration-300 motion-reduce:transition-none"
        style={{ width: `${(done / total) * 100}%` }}
      />
    </div>
  );
}
