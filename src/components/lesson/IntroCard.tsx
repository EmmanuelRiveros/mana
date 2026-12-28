import { useMessages } from '../../hooks/useLanguage';
import { narrateContext, narrateVerse } from '../../lib/narration';
import { ArtworkPlate } from '../art/ArtworkPlate';
import { AnnotatedText } from '../glossary/AnnotatedText';
import { SpeakButton } from '../layout/SpeakButton';
import { Mascot } from '../Mascot';
import { PassageLink } from '../passage/PassageLink';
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
            <blockquote className="font-serif text-xl leading-relaxed">
              <AnnotatedText>{passage.text}</AnnotatedText>
            </blockquote>
            <figcaption className="mt-1 -mr-2 -mb-2 flex items-center justify-between gap-3 font-bold text-amber-900">
              <PassageLink reference={passage.reference} />
              <SpeakButton
                narration={narrateVerse(passage.id, passage.text)}
                label={t.speech.verse(passage.reference)}
              />
            </figcaption>
          </figure>
          {study.artworkId && <ArtworkPlate artworkId={study.artworkId} layout="wide" />}
          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-bold">{t.lesson.context}</h3>
              <SpeakButton narration={narrateContext(passage.id, passage.context)} label={t.speech.context} />
            </div>
            <p className="leading-relaxed">
              <AnnotatedText>{passage.context}</AnnotatedText>
            </p>
          </section>
        </>
      ) : (
        <p className="text-lg leading-relaxed">{t.heartPractice.intro}</p>
      )}
    </div>
  );
}
