import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useContent, useMessages } from '../../hooks/useLanguage';
import { usePassage } from '../../hooks/usePassage';
import { stopSpeaking } from '../../lib/speech';
import { Citation } from '../layout/Citation';
import { PassageSheet } from './PassageSheet';

interface PassageLinkProps {
  reference: string;
  onOpen?: () => void;
}

/**
 * Una cita que se toca para leer su pasaje encima de la pantalla actual. Al abrirlo se calla la lectura en voz alta.
 * Si el pasaje no está entre los extraídos, queda como texto normal.
 */
export function PassageLink({ reference, onOpen }: PassageLinkProps) {
  const t = useMessages();
  const { bible } = useContent().about;
  const { state, retry } = usePassage(reference);
  const [open, setOpen] = useState(false);
  if (state.status === 'missing') return <Citation reference={reference} />;
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t.passage.open(`${reference} (${bible.abbreviation})`)}
        data-passage-link
        onClick={() => {
          stopSpeaking();
          onOpen?.();
          if (state.status === 'failed') retry();
          setOpen(true);
        }}
        className="-mx-1 flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-left active:bg-black/5"
      >
        <BookOpen aria-hidden className="size-4 shrink-0 opacity-80" />
        <span className="underline decoration-current/50 decoration-dotted decoration-from-font underline-offset-4">
          <Citation reference={reference} />
        </span>
      </button>
      {/* En <body>, como las fichas del glosario: así no hereda la letra ni el color de donde está la cita. */}
      {open &&
        createPortal(
          <PassageSheet reference={reference} state={state} onRetry={retry} onClose={() => setOpen(false)} />,
          document.body,
        )}
    </>
  );
}
