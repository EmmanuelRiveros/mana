import type { ReactNode } from 'react';
import { useContent, useMessages } from '../../hooks/useLanguage';
import { isPlace } from '../../lib/glossary';
import type { GlossaryEntry } from '../../types/glossary';
import { PlaceLocation } from '../atlas/PlaceLocation';
import { Modal } from '../layout/Modal';
import { CategoryLabel } from './CategoryLabel';

interface GlossarySheetProps {
  entry: GlossaryEntry;
  onClose: () => void;
  /** Lleva al mapa de «Explorar». Dentro de una lección no está, porque habría que salir de ella. */
  onShowOnMap?: () => void;
}

/** La ficha completa de una entrada. Solo informa, así que se puede abrir en una lección. */
export function GlossarySheet({ entry, onClose, onShowOnMap }: GlossarySheetProps) {
  const t = useMessages();
  const { units } = useContent();
  const { category, title, nickname, shortDef, etymology, locationNote, disclaimer } = entry;
  const { keyMoments = [], relatedLessons = [] } = entry;
  const lessons = units
    .flatMap((unit) => unit.lessons.map((lesson) => ({ lesson, unit })))
    .filter(({ lesson }) => relatedLessons.includes(lesson.id));

  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <CategoryLabel category={category} />
          {nickname && <p className="font-bold text-stone-600">{nickname}</p>}
        </div>
        <p className="text-lg leading-snug">{shortDef}</p>
      </div>
      {etymology && (
        <Section title={t.glossary.etymology}>
          <p className="leading-relaxed">{etymology}</p>
        </Section>
      )}
      {(locationNote || isPlace(entry)) && (
        <Section title={t.glossary.location}>
          {isPlace(entry) && <PlaceLocation place={entry} onShowOnMap={onShowOnMap} />}
          {locationNote && <p className="leading-relaxed">{locationNote}</p>}
        </Section>
      )}
      {keyMoments.length > 0 && (
        <Section title={t.glossary.keyMoments}>
          <ul className="space-y-2">
            {keyMoments.map(({ reference, text }) => (
              <li key={reference} className="border-l-4 border-amber-300 pl-3 leading-snug">
                <span className="block text-sm font-bold text-amber-900">{reference}</span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {disclaimer && (
        <Section title={t.glossary.disclaimer}>
          <p className="rounded-xl bg-stone-100 p-3 leading-snug">{disclaimer}</p>
        </Section>
      )}
      {lessons.length > 0 && (
        <Section title={t.glossary.relatedLessons}>
          <ul className="space-y-2">
            {lessons.map(({ lesson, unit }) => (
              <li key={lesson.id} className="leading-snug">
                <span className="block font-bold">{lesson.title}</span>
                <span className="text-sm text-stone-600">{unit.title}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h3 className="font-bold">{title}</h3>
      {children}
    </section>
  );
}
