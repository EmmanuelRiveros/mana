import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { GUIDE_GAP, placeGuideCard } from '../../lib/guidePlacement';
import type { GlossaryEntry } from '../../types/glossary';
import { CategoryLabel } from './CategoryLabel';

interface GlossaryPeekProps {
  entry: GlossaryEntry;
  /** La palabra que se tocó. El globo sale a su lado. */
  anchorRef: RefObject<HTMLElement | null>;
  onReadMore: () => void;
  onClose: () => void;
}

/** Globo con la definición breve. Es un <dialog> transparente: tocar fuera o Escape lo cierran sin tocar nada más. */
export function GlossaryPeek({ entry, anchorRef, onReadMore, onClose }: GlossaryPeekProps) {
  const t = useMessages();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const detailId = useId();
  /** Dónde empezó el toque. Seleccionar texto y soltar fuera del globo no debe cerrarlo. */
  const pressed = useRef<EventTarget>(null);
  const [place, setPlace] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    moreRef.current?.focus({ preventScroll: true });
    return () => dialog?.close();
  }, []);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const card = cardRef.current;
    if (!anchor || !card) return;
    /** El botón principal de la lección. El globo sale encima de la palabra antes que taparlo. */
    const footer = anchor.closest('dialog')?.querySelector('[data-lesson-footer]');
    const measure = () => {
      const { top, bottom, left, width } = anchor.getBoundingClientRect();
      const centered = left + width / 2 - card.offsetWidth / 2;
      const rightmost = document.documentElement.clientWidth - GUIDE_GAP - card.offsetWidth;
      setPlace({
        top: placeGuideCard(
          { top, bottom },
          card.offsetHeight,
          window.innerHeight,
          footer?.getBoundingClientRect().top,
        ),
        left: Math.max(GUIDE_GAP, Math.min(centered, rightmost)),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [card, document.body]) observer.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [anchorRef]);

  return (
    <dialog
      ref={dialogRef}
      data-glossary-peek={entry.id}
      aria-labelledby={titleId}
      aria-describedby={detailId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // El navegador puede cerrarlo sin preguntar si se pulsa Escape varias veces seguidas.
      onClose={(event) => !event.currentTarget.open && onClose()}
      onPointerDown={(event) => {
        pressed.current = event.target;
      }}
      onClick={(event) => {
        const { target, currentTarget } = event;
        if (target === currentTarget && pressed.current === currentTarget) onClose();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent text-stone-800 backdrop:bg-stone-900/15"
    >
      <motion.div
        ref={cardRef}
        // Con «reducir movimiento» solo queda el fundido.
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        style={place}
        className="absolute max-h-[calc(100dvh-1.5rem)] w-80 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-4 shadow-xl"
      >
        <CategoryLabel category={entry.category} />
        <h2 id={titleId} className="mt-1.5 text-lg leading-tight font-bold">
          {entry.title}
        </h2>
        <p id={detailId} className="mt-1 leading-snug">
          {entry.shortDef}
        </p>
        <button
          ref={moreRef}
          type="button"
          onClick={onReadMore}
          className="mt-3 min-h-11 w-full bg-stone-100 px-4 font-bold text-stone-800 hover:bg-stone-200 active:bg-stone-200"
        >
          {t.glossary.readMore}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute top-1 right-1 grid size-11 place-items-center text-stone-500 hover:bg-stone-100"
        >
          <X aria-hidden className="size-5" />
        </button>
      </motion.div>
    </dialog>
  );
}
