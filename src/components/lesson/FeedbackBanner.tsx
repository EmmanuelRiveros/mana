import { motion, useReducedMotion } from 'framer-motion';
import { CircleCheck, CircleX, Lightbulb, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { PANEL_SPRING, POP_SPRING } from '../../lib/motion';
import { narrateExplanation } from '../../lib/narration';
import type { NearMiss, Verdict } from '../../lib/nearMiss';
import type { Exercise } from '../../types/lesson';
import { ArtworkPlate } from '../art/ArtworkPlate';
import { Button } from '../layout/Button';
import { Citation } from '../layout/Citation';
import { SpeakButton } from '../layout/SpeakButton';
import { Mascot } from '../Mascot';

const STYLES = {
  correct: {
    Icon: CircleCheck,
    panel: 'bg-emerald-100 text-emerald-950 shadow-emerald-100',
    tone: 'success',
    mood: 'celebrate',
  },
  almost: {
    Icon: Lightbulb,
    panel: 'bg-amber-100 text-amber-950 shadow-amber-100',
    mood: 'encourage',
  },
  wrong: {
    Icon: CircleX,
    panel: 'bg-rose-100 text-rose-950 shadow-rose-100',
    tone: 'danger',
    mood: 'encourage',
  },
} as const satisfies Record<Verdict, { Icon: LucideIcon } & Record<string, unknown>>;

interface BannerProps {
  verdict: Verdict;
  className: string;
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

/** Panel que sube desde abajo al comprobar. Su color, su icono y la paloma dependen del resultado. */
function Banner({ verdict, className, ref, children }: BannerProps) {
  const t = useMessages();
  const { Icon, panel, mood } = STYLES[verdict];
  /** Con «reducir movimiento» el panel aparece ya en su sitio. */
  const still = useReducedMotion();
  return (
    <motion.div
      ref={ref}
      tabIndex={ref ? -1 : undefined}
      data-verdict={verdict}
      initial={still ? false : { y: '100%' }}
      animate={{ y: 0 }}
      transition={PANEL_SPRING}
      // La sombra prolonga el fondo hacia abajo: tapa el hueco que deja el rebote del spring.
      className={`shadow-[0_64px_0] px-5 outline-hidden ${panel} ${className}`}
    >
      <p className="flex items-center gap-2 text-xl font-bold">
        <motion.span
          initial={still ? false : { scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ ...POP_SPRING, delay: 0.2 }}
        >
          <Icon aria-hidden className="size-6" />
        </motion.span>
        {t.lesson[verdict]}
        <Mascot mood={mood} className="-my-2 ml-auto size-14 short:hidden" />
      </p>
      {children}
    </motion.div>
  );
}

interface FeedbackBannerProps {
  exercise: Exercise;
  isCorrect: boolean;
  onContinue: () => void;
}

/** Resultado final de un ejercicio, con su explicación y, si lo tiene, su cuadro. */
export function FeedbackBanner({ exercise, isCorrect, onContinue }: FeedbackBannerProps) {
  const t = useMessages();
  const ref = useRef<HTMLDivElement>(null);
  const verdict = isCorrect ? 'correct' : 'wrong';
  // El botón «Comprobar» desaparece: el foco pasa al panel, que se lee entero y deja su botón a un paso.
  useEffect(() => ref.current?.focus(), []);
  return (
    <Banner ref={ref} verdict={verdict} className="flex max-h-[70dvh] shrink-0 flex-col pt-4 pb-safe-6">
      {/* Si no cabe todo, se desplaza solo esto: «Continuar» queda siempre a la vista. */}
      <div className="-mx-5 mt-2 min-h-0 overflow-y-auto px-5 pb-1.5">
        <p className="leading-snug">{exercise.explanation}</p>
        <div className="-mr-2 flex items-center justify-between gap-3">
          <p className="text-sm font-bold">
            <Citation reference={exercise.reference} />
          </p>
          <SpeakButton
            narration={narrateExplanation(exercise)}
            label={t.speech.explanation}
            className="-my-1.5"
          />
        </div>
        {exercise.artworkPlacement === 'after_answer' && exercise.artworkId && (
          <div className="mt-2">
            <ArtworkPlate artworkId={exercise.artworkId} layout="row" />
          </div>
        )}
      </div>
      <Button tone={STYLES[verdict].tone} className="mt-0.5 shrink-0" onClick={onContinue}>
        {t.lesson.continue}
      </Button>
    </Banner>
  );
}

/**
 * Aviso de que solo queda un error al ordenar. No muestra el orden correcto ni la explicación. No toma el foco
 * ni tiene botón: se cierra al mover una tarjeta.
 */
export function NearMissBanner({ nearMiss }: { nearMiss: NearMiss }) {
  const t = useMessages();
  const { kind, correctCount, total } = nearMiss;
  return (
    <Banner verdict="almost" className="pt-3 pb-1">
      <p className="mt-1 leading-snug">
        {kind === 'swap' ? t.lesson.almostSwap(correctCount, total) : t.lesson.almostMoveOne}
      </p>
    </Banner>
  );
}
