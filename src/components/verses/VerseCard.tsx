import { useMessages } from '../../hooks/useLanguage';
import { narrateVerse } from '../../lib/narration';
import { Citation } from '../layout/Citation';
import { SpeakButton } from '../layout/SpeakButton';

interface VerseCardProps {
  /** El de su lección o su versículo del día. */
  id: string;
  text: string;
  reference: string;
  /** Lección de la que sale el versículo. */
  source?: string;
}

export function VerseCard({ id, text, reference, source }: VerseCardProps) {
  const t = useMessages();
  return (
    <figure className="rounded-2xl border-2 border-stone-200 bg-white p-4">
      <blockquote className="font-serif text-lg leading-snug">{text}</blockquote>
      <figcaption className="mt-1 -mr-2 -mb-2 flex items-center gap-1 text-sm">
        <div className="flex flex-1 flex-wrap justify-between gap-x-3">
          <span className="font-bold text-amber-900">
            <Citation reference={reference} />
          </span>
          {source && <span className="text-stone-600">{source}</span>}
        </div>
        <SpeakButton narration={narrateVerse(id, text)} label={t.speech.verse(reference)} />
      </figcaption>
    </figure>
  );
}
