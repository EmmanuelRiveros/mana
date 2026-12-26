import { Citation } from '../layout/Citation';

interface VerseCardProps {
  text: string;
  reference: string;
  /** Lección de la que sale el versículo. */
  source?: string;
}

export function VerseCard({ text, reference, source }: VerseCardProps) {
  return (
    <figure className="rounded-2xl border-2 border-stone-200 bg-white p-4">
      <blockquote className="font-serif text-lg leading-snug">{text}</blockquote>
      <figcaption className="mt-3 flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="font-bold text-amber-900">
          <Citation reference={reference} />
        </span>
        {source && <span className="text-stone-600">{source}</span>}
      </figcaption>
    </figure>
  );
}
