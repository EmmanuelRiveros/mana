import { motion } from 'framer-motion';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { placeGuideCard } from '../../lib/guidePlacement';
import { Button } from '../layout/Button';

/** Cuánto sobresale el recuadro iluminado alrededor de lo que señala. */
const HALO = 6;

export interface GuideStep {
  /** Lo que señala, que ya tiene que estar en la página. */
  selector: string;
  title: string;
  detail: string;
  /** Al tocar lo señalado. */
  onOpen: () => void;
}

interface Place {
  spot: { top: number; left: number; width: number; height: number };
  cardTop: number;
}

interface QuickGuideProps {
  steps: GuideStep[];
  /** Al terminarla u omitirla. */
  onClose: () => void;
}

/** Recorrido breve de Aprender: atenúa la pantalla, ilumina una cosa y la explica. Usa <dialog> para el foco y Escape. */
export function QuickGuide({ steps, onClose }: QuickGuideProps) {
  const t = useMessages();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const detailId = useId();
  const [index, setIndex] = useState(0);
  const [place, setPlace] = useState<Place>();
  const { selector, title, detail, onOpen } = steps[index];
  const isLast = index === steps.length - 1;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      window.scrollTo(0, 0);
    };
  }, []);

  useLayoutEffect(() => {
    const target = document.querySelector(selector);
    const card = cardRef.current;
    if (!target || !card) return;
    // Lo que va fijo abajo ya se ve, y pedirlo llevaría la página hasta el final.
    if (!target.closest('.sticky')) target.scrollIntoView({ block: 'start' });
    mainRef.current?.focus({ preventScroll: true });
    const measure = () => {
      const { top, bottom, left, width, height } = target.getBoundingClientRect();
      setPlace({
        spot: { top: top - HALO, left: left - HALO, width: width + 2 * HALO, height: height + 2 * HALO },
        cardTop: placeGuideCard(
          { top: top - HALO, bottom: bottom + HALO },
          card.offsetHeight,
          window.innerHeight,
        ),
      });
    };
    measure();
    // Al girar el teléfono, desplazar la página o terminar de cargar la letra, todo sigue en su sitio.
    const observer = new ResizeObserver(measure);
    for (const element of [target, card, document.body]) observer.observe(element);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [selector]);

  return (
    <dialog
      ref={dialogRef}
      data-guide
      aria-labelledby={titleId}
      aria-describedby={detailId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // El navegador puede cerrarla sin preguntar si se pulsa Escape varias veces seguidas.
      onClose={(event) => !event.currentTarget.open && onClose()}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent text-stone-800 backdrop:bg-transparent"
    >
      {place && (
        // Quien toca el botón iluminado quiere usarlo. Con el teclado o un lector de pantalla se cierra antes la guía.
        <motion.div
          key={selector}
          aria-hidden
          data-guide-spot
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          onClick={() => {
            onClose();
            onOpen();
          }}
          style={place.spot}
          // La sombra, enorme y sin difuminar, es lo que atenúa el resto de la pantalla.
          className="absolute cursor-pointer rounded-3xl shadow-[0_0_0_200vmax_rgb(28_25_23/0.6)] ring-4 ring-amber-400"
        />
      )}
      <div
        ref={cardRef}
        style={{ top: place?.cardTop ?? 0 }}
        className="absolute inset-x-3 mx-auto max-h-[calc(100dvh-1.5rem)] max-w-sm overflow-y-auto rounded-3xl bg-cream p-4 shadow-xl"
      >
        <div aria-live="polite">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id={titleId} className="text-lg leading-tight font-bold">
              {title}
            </h2>
            {steps.length > 1 && (
              <p className="shrink-0 text-sm font-bold text-stone-600">
                {t.countOf(index + 1, steps.length)}
              </p>
            )}
          </div>
          <p id={detailId} className="mt-1 leading-snug">
            {detail}
          </p>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 shrink-0 px-2 font-bold text-stone-600 underline underline-offset-4 active:text-stone-900"
          >
            {t.guide.skip}
          </button>
          <Button ref={mainRef} onClick={() => (isLast ? onClose() : setIndex(index + 1))}>
            {isLast ? t.guide.done : t.guide.next}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
