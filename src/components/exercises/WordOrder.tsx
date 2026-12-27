import { LayoutGroup, motion, type PanInfo } from 'framer-motion';
import { useId, useRef, useState } from 'react';
import { useGrab } from '../../hooks/useGrab';
import { useMessages } from '../../hooks/useLanguage';
import { useRevealWhen } from '../../hooks/useRevealWhen';
import { blankUnder, placeChip, scrollUpNearEdge } from '../../lib/dragging';
import { DRAGGED, LANDED, LIFTED, MOVE_SPRING, SNAP_BACK } from '../../lib/motion';
import type { WordOrderExercise } from '../../types/lesson';
import type { ExerciseProps } from './types';

const CHIP = 'rounded-xl border-2 border-b-4 px-3 py-2 text-lg';
const PRESSABLE = 'enabled:active:mb-0.5 enabled:active:translate-y-0.5 enabled:active:border-b-2';

export function WordOrder({ exercise, checked, onAnswer }: ExerciseProps<WordOrderExercise>) {
  const { words, correctOrder, prefilledIndexes = [] } = exercise;
  const t = useMessages();
  /** Para cada hueco, por su posición en la frase, la ficha colocada (su posición en `words`). */
  const [placed, setPlaced] = useState<Record<number, number>>({});
  /** El hueco que hay bajo la ficha que se arrastra. */
  const [over, setOver] = useState<number>();
  /** La última ficha soltada: ya venía en el aire, así que no se levanta otra vez al llegar. */
  const [dropped, setDropped] = useState<number>();
  const sentenceRef = useRef<HTMLDivElement>(null);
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

  function blankAt(event: DragEvent): number | undefined {
    const blank = blankUnder(sentenceRef.current, event);
    return blank === undefined ? undefined : Number(blank);
  }

  function drop(chip: number, event: DragEvent, from?: number) {
    setOver(undefined);
    if (event.type === 'pointercancel') return;
    const blank = blankAt(event);
    if (blank === from) return;
    setDropped(chip);
    if (blank !== undefined) update(placeChip(placed, chip, blank));
    // Soltar fuera una ficha colocada la devuelve al banco.
    else if (from !== undefined) removeFrom(from);
  }

  // Cada ficha conserva su `layoutId` en el hueco y en el banco: por eso vuela de un sitio al otro.
  return (
    <LayoutGroup id={groupId}>
      <div ref={sentenceRef} className="flex flex-wrap items-center gap-x-2 gap-y-3 font-serif text-xl">
        {correctOrder.map((word, index) => {
          if (prefilledIndexes.includes(index)) {
            return (
              <motion.span key={index} layout="position" transition={MOVE_SPRING}>
                {word}
              </motion.span>
            );
          }
          const chip = placed[index];
          const style = !checked
            ? 'border-amber-500 bg-amber-100'
            : words[chip] === word
              ? 'border-emerald-700 bg-emerald-100'
              : 'border-rose-700 bg-rose-100 line-through';
          return (
            // El hueco no se mueve con la ficha: así se sabe si se suelta otra vez en él.
            <span key={index} data-blank={index} className="grid">
              {chip === undefined ? (
                <motion.span
                  layout="position"
                  transition={MOVE_SPRING}
                  className={`h-12 w-20 rounded-xl border-2 border-dashed ${over === index ? 'border-amber-700 bg-amber-200' : index === nextBlank ? 'border-amber-500 bg-amber-50' : 'border-stone-300'}`}
                >
                  <span className="sr-only">{t.exercise.blank}</span>
                </motion.span>
              ) : (
                <Chip
                  key={chip}
                  id={chip}
                  word={words[chip]}
                  label={checked ? undefined : t.exercise.remove(words[chip])}
                  disabled={checked}
                  lifted={chip !== dropped}
                  className={`${style} ${over === index ? 'ring-4 ring-amber-500' : ''}`}
                  onPress={() => {
                    setDropped(undefined);
                    removeFrom(index);
                  }}
                  onDrag={(event) => {
                    const blank = blankAt(event);
                    setOver(blank === index ? undefined : blank);
                  }}
                  onDrop={(event) => drop(chip, event, index)}
                />
              )}
            </span>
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
              <Chip
                key={chip}
                id={chip}
                word={word}
                className="border-stone-300 bg-white"
                onPress={() => {
                  setDropped(undefined);
                  if (nextBlank !== undefined) update({ ...placed, [nextBlank]: chip });
                }}
                onDrag={(event, { offset }) => {
                  scrollUpNearEdge(sentenceRef.current, event, offset.y);
                  setOver(blankAt(event));
                }}
                onDrop={(event) => drop(chip, event)}
              />
            ),
          )}
        </div>
      )}
    </LayoutGroup>
  );
}

type DragEvent = MouseEvent | TouchEvent | PointerEvent;

interface ChipProps {
  id: number;
  word: string;
  label?: string;
  disabled?: boolean;
  /** Se levanta al aparecer y se posa. */
  lifted?: boolean;
  className: string;
  onPress: () => void;
  onDrag: (event: DragEvent, info: PanInfo) => void;
  onDrop: (event: DragEvent) => void;
}

/** Ficha que se toca o se arrastra. Es pequeña: la pantalla se puede desplazar desde cualquier otro sitio. */
function Chip({ id, word, label, disabled, lifted = false, className, onPress, onDrag, onDrop }: ChipProps) {
  const grab = useGrab();
  return (
    // El viaje y el tamaño van en elementos distintos: en uno solo, el viaje anularía el tamaño.
    <motion.span
      layoutId={`chip-${id}`}
      transition={MOVE_SPRING}
      {...grab}
      drag={!disabled}
      dragSnapToOrigin
      dragMomentum={false}
      dragTransition={SNAP_BACK}
      whileDrag={DRAGGED}
      onDrag={onDrag}
      onDragEnd={onDrop}
      className="relative z-10 grid touch-none rounded-xl select-none"
    >
      <motion.button
        initial={lifted ? LIFTED : false}
        animate={LANDED}
        transition={MOVE_SPRING}
        type="button"
        disabled={disabled}
        onClick={onPress}
        aria-label={label}
        className={`${CHIP} ${PRESSABLE} ${className}`}
      >
        {word}
      </motion.button>
    </motion.span>
  );
}
