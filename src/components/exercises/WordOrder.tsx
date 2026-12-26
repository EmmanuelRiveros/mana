import { LayoutGroup, motion } from 'framer-motion';
import { useId, useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { useRevealWhen } from '../../hooks/useRevealWhen';
import { LANDED, LIFTED, MOVE_SPRING } from '../../lib/motion';
import type { WordOrderExercise } from '../../types/lesson';
import type { ExerciseProps } from './types';

const CHIP = 'rounded-xl border-2 border-b-4 px-3 py-2 text-lg';
const PRESSABLE = 'enabled:active:mb-0.5 enabled:active:translate-y-0.5 enabled:active:border-b-2';

export function WordOrder({ exercise, checked, onAnswer }: ExerciseProps<WordOrderExercise>) {
  const { words, correctOrder, prefilledIndexes = [] } = exercise;
  const t = useMessages();
  /** Para cada hueco, por su posición en la frase, la ficha colocada (su posición en `words`). */
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const solutionRef = useRevealWhen<HTMLParagraphElement>(checked);
  const groupId = useId();
  const blanks = correctOrder.map((_, index) => index).filter((index) => !prefilledIndexes.includes(index));
  const usedChips = Object.values(placed);
  const nextBlank = blanks.find((blank) => !(blank in placed));

  function update(next: Record<number, number>) {
    setPlaced(next);
    const complete = blanks.every((blank) => blank in next);
    // Se comparan las palabras y no las fichas: si la frase repite una, cualquiera de sus fichas vale.
    onAnswer(complete ? blanks.every((blank) => words[next[blank]] === correctOrder[blank]) : null);
  }

  function removeFrom(blank: number) {
    const next = { ...placed };
    delete next[blank];
    update(next);
  }

  // Cada ficha conserva su `layoutId` en el hueco y en el banco: por eso vuela de un sitio al otro.
  return (
    <LayoutGroup id={groupId}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3 font-serif text-xl">
        {correctOrder.map((word, index) => {
          if (prefilledIndexes.includes(index)) {
            return (
              <motion.span key={index} layout="position" transition={MOVE_SPRING}>
                {word}
              </motion.span>
            );
          }
          if (!(index in placed)) {
            return (
              <motion.span
                key={index}
                layout="position"
                transition={MOVE_SPRING}
                className={`h-12 w-20 rounded-xl border-2 border-dashed ${index === nextBlank ? 'border-amber-500 bg-amber-50' : 'border-stone-300'}`}
              >
                <span className="sr-only">{t.exercise.blank}</span>
              </motion.span>
            );
          }
          const chip = words[placed[index]];
          const style = !checked
            ? 'border-amber-500 bg-amber-100'
            : chip === word
              ? 'border-emerald-700 bg-emerald-100'
              : 'border-rose-700 bg-rose-100 line-through';
          return (
            // El viaje y el tamaño van en elementos distintos: en uno solo, el viaje anularía el tamaño.
            <motion.span
              key={`chip-${placed[index]}`}
              layoutId={`chip-${placed[index]}`}
              transition={MOVE_SPRING}
              className="relative z-10 grid"
            >
              <motion.button
                initial={LIFTED}
                animate={LANDED}
                transition={MOVE_SPRING}
                type="button"
                disabled={checked}
                onClick={() => removeFrom(index)}
                aria-label={checked ? undefined : t.exercise.remove(chip)}
                className={`${CHIP} ${PRESSABLE} ${style}`}
              >
                {chip}
              </motion.button>
            </motion.span>
          );
        })}
      </div>

      {checked ? (
        <p ref={solutionRef} className="mt-6 scroll-my-4">
          <span className="font-bold">{t.exercise.solution}</span>{' '}
          <span className="font-serif text-lg">{correctOrder.join(' ')}</span>
        </p>
      ) : (
        <div className="mt-8 flex flex-wrap gap-3 border-t-2 border-stone-200 pt-6 font-serif">
          {words.map((word, chip) =>
            usedChips.includes(chip) ? (
              <span
                key={chip}
                aria-hidden
                className={`${CHIP} border-stone-200 bg-stone-100 text-transparent select-none`}
              >
                {word}
              </span>
            ) : (
              <motion.button
                key={chip}
                layoutId={`chip-${chip}`}
                transition={MOVE_SPRING}
                type="button"
                onClick={() => nextBlank !== undefined && update({ ...placed, [nextBlank]: chip })}
                className={`${CHIP} ${PRESSABLE} border-stone-300 bg-white`}
              >
                {word}
              </motion.button>
            ),
          )}
        </div>
      )}
    </LayoutGroup>
  );
}
