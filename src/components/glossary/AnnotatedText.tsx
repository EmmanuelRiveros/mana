import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useContent } from '../../hooks/useLanguage';
import { annotateText } from '../../lib/glossary';
import { GlossaryPeek } from './GlossaryPeek';
import { GlossarySheet } from './GlossarySheet';

/**
 * Un texto de lectura con las palabras del glosario subrayadas. Al tocar una sale un globo, y de ahí se abre su ficha,
 * todo encima de la pantalla actual. Solo para leer: nunca en fichas, huecos ni botones de respuesta.
 */
export function AnnotatedText({ children: text }: { children: string }) {
  const { glossary } = useContent();
  const segments = useMemo(() => annotateText(text, glossary), [text, glossary]);
  const [open, setOpen] = useState<{ entryId: string; view: 'peek' | 'sheet' }>();
  const anchorRef = useRef<HTMLElement>(null);
  const entry = open && glossary.find(({ id }) => id === open.entryId);
  const close = () => setOpen(undefined);

  return (
    <>
      {segments.map(({ text, entryId }, index) =>
        entryId ? (
          // Un <span> y no un <button>: así se parte entre líneas y se selecciona como el resto del texto.
          <span
            key={index}
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            data-glossary-term={entryId}
            onClick={(event) => {
              anchorRef.current = event.currentTarget;
              setOpen({ entryId, view: 'peek' });
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              event.currentTarget.click();
            }}
            // El relleno agranda lo que se puede tocar sin separar las líneas. A los lados no: se saldría al final de una línea.
            className="cursor-pointer rounded-md py-2 underline decoration-current/50 decoration-dotted decoration-from-font underline-offset-4 outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 active:bg-amber-200/60"
          >
            {text}
          </span>
        ) : (
          text
        ),
      )}
      {/* En <body>: un panel no puede ir dentro de un párrafo ni heredar la letra de la cita. */}
      {entry &&
        createPortal(
          open.view === 'peek' ? (
            <GlossaryPeek
              entry={entry}
              anchorRef={anchorRef}
              onReadMore={() => setOpen({ entryId: entry.id, view: 'sheet' })}
              onClose={close}
            />
          ) : (
            <GlossarySheet entry={entry} onClose={close} />
          ),
          document.body,
        )}
    </>
  );
}
