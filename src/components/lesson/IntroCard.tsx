import { useMessages } from '../../hooks/useLanguage';
import { Citation } from '../layout/Citation';
import { Mascot } from '../Mascot';
import type { Study } from './LessonRunner';
import { ScreenTitle } from './ScreenTitle';

export function IntroCard({ study }: { study: Study }) {
  const t = useMessages();
  const { passage } = study;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <ScreenTitle>{study.title}</ScreenTitle>
        <Mascot mood="neutral" className="-my-2 size-16" />
      </div>
      {passage ? (
        <>
          <figure className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5">
            <blockquote className="font-serif text-xl leading-relaxed">{passage.text}</blockquote>
            <figcaption className="mt-3 font-bold text-amber-900">
              <Citation reference={passage.reference} />
            </figcaption>
          </figure>
          <section>
            <h3 className="font-bold">{t.lesson.context}</h3>
            <p className="mt-1 leading-relaxed">{passage.context}</p>
          </section>
        </>
      ) : (
        <p className="text-lg leading-relaxed">{t.heartPractice.intro}</p>
      )}
    </div>
  );
}
