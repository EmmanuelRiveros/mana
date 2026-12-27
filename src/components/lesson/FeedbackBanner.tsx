import { motion, useReducedMotion } from 'framer-motion';
import { CircleCheck, CircleX, Lightbulb, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { PANEL_SPRING, POP_SPRING } from '../../lib/motion';
import { narrateExplanation } from '../../lib/narration';
import type { NearMiss, Verdict } from '../../lib/nearMiss';
import type { Exercise } from '../../types/lesson';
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
    tone: 'warning',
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
  action: string;
  onAction: () => void;
  children: ReactNode;
}

/** Panel que sube desde abajo al comprobar. Su color, su icono y la paloma dependen del resultado. */
function Banner({ verdict, action, onAction, children }: BannerProps) {
  const t = useMessages();
  const ref = useRef<HTMLDivElement>(null);
  const { Icon, panel, tone, mood } = STYLES[verdict];
  /** Con «reducir movimiento» el panel aparece ya en su sitio. */
  const still = useReducedMotion();
  // El botón «Comprobar» desaparece: el foco pasa al panel, que se lee entero y deja su botón a un paso.
  useEffect(() => ref.current?.focus(), []);
  return (
    <motion.div
      ref={ref}
      tabIndex={-1}
      data-verdict={verdict}
      initial={still ? false : { y: '100%' }}
      animate={{ y: 0 }}
      transition={PANEL_SPRING}
      // La sombra prolonga el fondo hacia abajo: tapa el hueco que deja el rebote del spring.
      className={`max-h-[70dvh] shrink-0 overflow-y-auto shadow-[0_64px_0] px-5 pt-4 pb-safe-6 outline-hidden ${panel}`}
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
      <Button tone={tone} className="mt-2" onClick={onAction}>
        {action}
      </Button>
    </motion.div>
  );
}

interface FeedbackBannerProps {
  exercise: Exercise;
  isCorrect: boolean;
  onContinue: () => void;
}

/** Resultado final de un ejercicio, con su explicación. */
export function FeedbackBanner({ exercise, isCorrect, onContinue }: FeedbackBannerProps) {
  const t = useMessages();
  return (
    <Banner verdict={isCorrect ? 'correct' : 'wrong'} action={t.lesson.continue} onAction={onContinue}>
      <p className="mt-2 leading-snug">{exercise.explanation}</p>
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
    </Banner>
  );
}

/** Aviso de que solo queda un error al ordenar. No dice qué sucesos son ni muestra la explicación. */
export function NearMissBanner({ nearMiss, onFix }: { nearMiss: NearMiss; onFix: () => void }) {
  const t = useMessages();
  const { kind, correctCount, total } = nearMiss;
  return (
    <Banner verdict="almost" action={t.lesson.fix} onAction={onFix}>
      <p className="mt-2 mb-4 leading-snug">
        {kind === 'swap' ? t.lesson.almostSwap(correctCount, total) : t.lesson.almostMoveOne}
      </p>
    </Banner>
  );
}
