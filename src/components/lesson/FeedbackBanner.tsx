import { motion } from 'framer-motion';
import { CircleCheck, CircleX } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { PANEL_SPRING, POP_SPRING } from '../../lib/motion';
import { narrateExplanation } from '../../lib/narration';
import type { Exercise } from '../../types/lesson';
import { Button } from '../layout/Button';
import { Citation } from '../layout/Citation';
import { SpeakButton } from '../layout/SpeakButton';
import { Mascot } from '../Mascot';

interface FeedbackBannerProps {
  exercise: Exercise;
  isCorrect: boolean;
  onContinue: () => void;
}

export function FeedbackBanner({ exercise, isCorrect, onContinue }: FeedbackBannerProps) {
  const t = useMessages();
  const ref = useRef<HTMLDivElement>(null);
  const Icon = isCorrect ? CircleCheck : CircleX;
  // El botón «Comprobar» desaparece: el foco pasa al panel, que se lee entero y deja «Continuar» a un paso.
  useEffect(() => ref.current?.focus(), []);
  return (
    <motion.div
      ref={ref}
      tabIndex={-1}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      transition={PANEL_SPRING}
      // La sombra prolonga el fondo hacia abajo: tapa el hueco que deja el rebote del spring.
      className={`max-h-[70dvh] shrink-0 overflow-y-auto shadow-[0_64px_0] px-5 pt-4 pb-safe-6 outline-hidden ${isCorrect ? 'bg-emerald-100 text-emerald-950 shadow-emerald-100' : 'bg-rose-100 text-rose-950 shadow-rose-100'}`}
    >
      <p className="flex items-center gap-2 text-xl font-bold">
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP_SPRING, delay: 0.2 }}>
          <Icon aria-hidden className="size-6" />
        </motion.span>
        {isCorrect ? t.lesson.correct : t.lesson.wrong}
        <Mascot mood={isCorrect ? 'celebrate' : 'encourage'} className="-my-2 ml-auto size-14 short:hidden" />
      </p>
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
      <Button tone={isCorrect ? 'success' : 'danger'} className="mt-2" onClick={onContinue}>
        {t.lesson.continue}
      </Button>
    </motion.div>
  );
}
