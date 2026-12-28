import { ArrowRight, Check, Sun } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import type { DailyVerse } from '../../types/lesson';
import { Citation } from '../layout/Citation';

interface DailyVerseCardProps {
  verse: DailyVerse;
  done: boolean;
  onOpen: () => void;
}

/**
 * El versículo de hoy con su botón para practicarlo. Tocar cualquier parte de la tarjeta también lo abre: el
 * `::after` del botón la cubre entera. Por eso el botón no lleva `relative` ni se mueve al pulsarlo.
 */
export function DailyVerseCard({ verse, done, onOpen }: DailyVerseCardProps) {
  const t = useMessages();
  return (
    <article data-daily-verse className="relative rounded-2xl border border-stone-300 bg-white p-4">
      <h2 className="flex items-center gap-2 font-bold">
        <Sun aria-hidden className="size-5 shrink-0 text-amber-700" />
        {t.dailyVerse.cardTitle}
      </h2>
      <p className="mt-3 font-serif text-lg leading-snug">{verse.text}</p>
      <p className="mt-2 text-sm text-stone-600">
        <Citation reference={verse.reference} />
      </p>
      <div
        className={`mt-3 flex flex-wrap items-center justify-between gap-x-3 ${done ? '-mb-2 border-t border-stone-200 pt-1' : ''}`}
      >
        {done && (
          <p className="flex items-center gap-1.5 font-bold text-emerald-800">
            {t.dailyVerse.done}
            <Check aria-hidden className="size-5 shrink-0" strokeWidth={3} />
          </p>
        )}
        <button
          type="button"
          onClick={onOpen}
          className={`flex items-center justify-center gap-2 font-bold after:absolute after:inset-0 after:rounded-2xl ${
            done
              ? 'min-h-11 text-stone-600 underline underline-offset-4 active:text-stone-900'
              : 'min-h-12 w-full bg-amber-100 px-4 py-2 text-amber-900 hover:bg-amber-200 active:bg-amber-200'
          }`}
        >
          {done ? t.dailyVerse.again : t.dailyVerse.practice}
          {!done && <ArrowRight aria-hidden className="size-5 shrink-0" />}
        </button>
      </div>
    </article>
  );
}
