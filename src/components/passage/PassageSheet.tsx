import { useContent, useMessages } from '../../hooks/useLanguage';
import type { PassageState } from '../../hooks/usePassage';
import { READING_SIZES, useSettingsStore } from '../../store/useSettingsStore';
import type { Passage } from '../../types/passage';
import { Button } from '../layout/Button';
import { Modal } from '../layout/Modal';
import { ReadingSizeButtons } from './ReadingSizeButtons';

interface PassageSheetProps {
  reference: string;
  state: PassageState;
  onRetry: () => void;
  onClose: () => void;
}

/** Panel para leer con calma el pasaje de una cita. Cerrarlo deja la lección tal como estaba. */
export function PassageSheet({ reference, state, onRetry, onClose }: PassageSheetProps) {
  const t = useMessages();
  const { bible } = useContent().about;
  const isReady = state.status === 'ready';
  const numbersAt = reference.lastIndexOf(' ') + 1;
  return (
    <Modal
      title={
        // Si no cabe en una línea, se parte antes de los números y no por el guion.
        <>
          {reference.slice(0, numbersAt)}
          <span className="whitespace-nowrap">{reference.slice(numbersAt)}</span>
        </>
      }
      subtitle={isReady ? state.passage.translation : undefined}
      actions={isReady && <ReadingSizeButtons />}
      onClose={onClose}
    >
      {isReady && <Verses passage={state.passage} />}
      {state.status === 'loading' && <p role="status">{t.passage.loading}</p>}
      {state.status === 'failed' && (
        <>
          <p role="alert">{t.passage.failed}</p>
          <Button tone="neutral" onClick={onRetry}>
            {t.passage.retry}
          </Button>
        </>
      )}
      {isReady && (
        <footer className="border-t border-stone-200 pt-3 text-xs leading-relaxed text-stone-600">
          <p>
            {bible.name} ({bible.abbreviation}). {bible.credits[0]}
          </p>
          <p>
            {t.about.license}{' '}
            <a
              href={bible.licenseUrl}
              target="_blank"
              rel="noreferrer"
              className="text-amber-800 underline underline-offset-2"
            >
              {bible.licenseName}
            </a>
          </p>
        </footer>
      )}
    </Modal>
  );
}

/** Un versículo por párrafo. Si hay destacados, llevan una franja al lado y los demás dejan su hueco, para ir alineados. */
function Verses({ passage: { verses, highlightVerses = [] } }: { passage: Passage }) {
  const savedSize = useSettingsStore((settings) => settings.readingSize);
  const size = READING_SIZES.includes(savedSize) ? savedSize : READING_SIZES[0];
  return (
    <div data-passage-text style={{ fontSize: `${size}rem` }} className="font-serif leading-[1.65]">
      {verses.map(({ verse, text }) => (
        <p
          key={verse}
          data-verse={verse}
          data-highlighted={highlightVerses.includes(verse) || undefined}
          className={`py-1 wrap-break-word ${highlightVerses.length > 0 ? 'border-l-4 border-transparent px-2' : ''} data-highlighted:rounded-r-xl data-highlighted:border-amber-400 data-highlighted:bg-amber-100/60`}
        >
          <sup className="mr-1 font-sans text-[0.65em] font-bold text-amber-800">{verse}</sup>
          {text}
        </p>
      ))}
    </div>
  );
}
