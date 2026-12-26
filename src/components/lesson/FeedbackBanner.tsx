import { motion } from 'framer-motion';
import { CircleCheck, CircleX } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { SPRING } from '../../lib/motion';
import type { Exercise } from '../../types/lesson';
import { Button } from '../layout/Button';
import { Citation } from '../layout/Citation';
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
      transition={SPRING}
      // La sombra prolonga el fondo hacia abajo: tapa el hueco que deja el rebote del spring.
      className={`max-h-[70dvh] shrink-0 overflow-y-auto shadow-[0_16px_0] px-5 pt-4 pb-6 outline-hidden ${isCorrect ? 'bg-emerald-100 text-emerald-950 shadow-emerald-100' : 'bg-rose-100 text-rose-950 shadow-rose-100'}`}
    >
      <p className="flex items-center gap-2 text-xl font-bold">
        <motion.span
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ ...SPRING, bounce: 0.6, delay: 0.1 }}
        >
          <Icon aria-hidden className="size-6" />
        </motion.span>
        {isCorrect ? t.lesson.correct : t.lesson.wrong}
        <Mascot mood={isCorrect ? 'celebrate' : 'encourage'} className="-my-2 ml-auto size-14 short:hidden" />
      </p>
      <p className="mt-2 leading-snug">{exercise.explanation}</p>
      <p className="mt-2 text-sm font-bold">
        <Citation reference={exercise.reference} />
      </p>
      <Button tone={isCorrect ? 'success' : 'danger'} className="mt-4" onClick={onContinue}>
        {t.lesson.continue}
      </Button>
    </motion.div>
  );
}
