import { Sun } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import type { Progress } from '../../lib/progress';
import { getUnitTheme } from '../../lib/unitThemes';
import type { DailyVerse, Unit } from '../../types/lesson';
import { Button } from '../layout/Button';
import { PageHeader } from '../layout/PageHeader';
import { Mascot } from '../Mascot';
import { VerseCard } from './VerseCard';

interface VersesTabProps {
  units: Unit[];
  dailyVerses: DailyVerse[];
  progress: Progress;
  onGoToLearn: () => void;
}

/** Versículos de las lecciones completadas, por unidad, y versículos del día completados. */
export function VersesTab({ units, dailyVerses, progress, onGoToLearn }: VersesTabProps) {
  const t = useMessages();
  const daily = dailyVerses.filter((verse) => progress.completedVerseIds.includes(verse.id));
  const groups = units
    .map((unit) => ({
      unit,
      lessons: unit.lessons.filter((lesson) => progress.completedLessonIds.includes(lesson.id)),
    }))
    .filter((group) => group.lessons.length > 0);
  const unlocked = daily.length + groups.reduce((sum, group) => sum + group.lessons.length, 0);
  const total = dailyVerses.length + units.reduce((sum, unit) => sum + unit.lessons.length, 0);

  return (
    <>
      <PageHeader title={t.nav.verses} detail={t.countOf(unlocked, total)} />
      <main className="space-y-8 px-5 pt-5 pb-safe-28">
        {unlocked === 0 && (
          <div className="space-y-4 pt-10 text-center">
            <Mascot mood="neutral" className="mx-auto size-24" />
            <h3 className="text-xl font-bold">{t.verses.emptyTitle}</h3>
            <p>{t.verses.emptyDetail}</p>
            <Button onClick={onGoToLearn}>{t.verses.goToLearn}</Button>
          </div>
        )}
        {daily.length > 0 && (
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 font-bold text-amber-900">
              <Sun aria-hidden className="size-5" />
              {t.verses.daily}
            </h3>
            {daily.map((verse) => (
              <VerseCard key={verse.id} id={verse.id} text={verse.text} reference={verse.reference} />
            ))}
          </section>
        )}
        {groups.map(({ unit, lessons }) => (
          <section key={unit.id} className="space-y-3">
            <h3 className={`font-bold ${getUnitTheme(unit.colorTheme).label}`}>{unit.title}</h3>
            {lessons.map((lesson) => (
              <VerseCard
                key={lesson.id}
                id={lesson.id}
                text={lesson.verseText}
                reference={lesson.verseRef}
                source={lesson.title}
              />
            ))}
          </section>
        ))}
      </main>
    </>
  );
}
