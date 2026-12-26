import { Sun } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import type { DailyVerse } from '../../types/lesson';
import { Citation } from '../layout/Citation';

interface DailyVerseCardProps {
  verse: DailyVerse;
  done: boolean;
  onOpen: () => void;
}

export function DailyVerseCard({ verse, done, onOpen }: DailyVerseCardProps) {
  const t = useMessages();
  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full rounded-2xl border-2 border-b-4 border-amber-300 bg-amber-50 p-4 text-left active:mb-0.5 active:translate-y-0.5 active:border-b-2"
    >
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span className="flex items-center gap-2 font-bold whitespace-nowrap text-amber-900">
          <Sun aria-hidden className="size-5" />
          {t.dailyVerse.title}
        </span>
        {done ? (
          <span className="rounded-full bg-emerald-700 px-3 py-1 text-sm font-bold text-white">
            {t.dailyVerse.done}
          </span>
        ) : (
          <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-amber-900">
            {t.dailyVerse.pending}
          </span>
        )}
      </span>
      <span className="mt-3 block font-serif text-lg leading-snug">{verse.text}</span>
      <span className="mt-2 block text-sm text-stone-600">
        <Citation reference={verse.reference} />
      </span>
    </button>
  );
}
