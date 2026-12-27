import { Check, X } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { useRevealWhen } from '../../hooks/useRevealWhen';
import { Grip } from './Grip';

const STYLES = {
  idle: 'border-stone-300 bg-white',
  selected: 'border-amber-500 bg-amber-100',
  correct: 'border-emerald-700 bg-emerald-100 text-emerald-950',
  wrong: 'border-rose-700 bg-rose-100 text-rose-950',
  dimmed: 'border-stone-200 bg-white text-stone-500',
};

interface OptionButtonProps {
  label: string;
  selected: boolean;
  isCorrect: boolean;
  checked: boolean;
  /** Muestra el asa para arrastrarla. */
  grip?: boolean;
  onSelect: () => void;
}

/** Opción de respuesta única. Tras comprobar, marca la correcta y, si se falló, también la elegida. */
export function OptionButton({ label, selected, isCorrect, checked, grip, onSelect }: OptionButtonProps) {
  const t = useMessages();
  const ref = useRevealWhen<HTMLButtonElement>(checked && isCorrect);
  const style = checked
    ? isCorrect
      ? 'correct'
      : selected
        ? 'wrong'
        : 'dimmed'
    : selected
      ? 'selected'
      : 'idle';
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={selected}
      disabled={checked}
      onClick={onSelect}
      className={`flex min-h-14 scroll-my-4 w-full items-center justify-between gap-3 border-2 border-b-4 px-4 py-3 text-left text-lg enabled:active:mb-0.5 enabled:active:translate-y-0.5 enabled:active:border-b-2 ${STYLES[style]}`}
    >
      {label}
      {grip && !checked && <Grip />}
      {style === 'correct' && (
        <Check aria-label={t.exercise.correctOption} className="size-6 shrink-0" strokeWidth={3} />
      )}
      {style === 'wrong' && (
        <X aria-label={t.exercise.wrongOption} className="size-6 shrink-0" strokeWidth={3} />
      )}
    </button>
  );
}
