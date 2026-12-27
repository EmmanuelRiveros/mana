import { motion, type PanInfo } from 'framer-motion';
import { useRef, useState, type ReactNode } from 'react';
import { useFits } from '../../hooks/useFits';
import { useGrab } from '../../hooks/useGrab';
import { useMessages } from '../../hooks/useLanguage';
import { blankUnder, scrollUpNearEdge } from '../../lib/dragging';
import { DRAGGED, SNAP_BACK } from '../../lib/motion';
import type { FillBlankExercise } from '../../types/lesson';
import { OptionButton } from './OptionButton';
import type { ExerciseProps } from './types';

export function FillBlank({ exercise, checked, onAnswer }: ExerciseProps<FillBlankExercise>) {
  const { sentenceParts, options, correctAnswer } = exercise;
  const t = useMessages();
  const correctIndex = options.indexOf(correctAnswer);
  const [selected, setSelected] = useState<number | null>(null);
  /** Hay una opción encima de la frase, lista para soltarse. */
  const [over, setOver] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fits = useFits(rootRef);
  const [before, after] = sentenceParts;

  function select(index: number) {
    setSelected(index);
    onAnswer(index === correctIndex);
  }
  return (
    <div ref={rootRef}>
      {/* Se puede soltar en cualquier parte de la frase: solo hay un hueco. */}
      <p data-blank="0" className="font-serif text-xl leading-relaxed">
        {before}
        <span
          className={`inline-block min-w-24 border-b-2 px-1 text-center font-bold ${over ? 'border-amber-700 bg-amber-200' : 'border-stone-400'}`}
        >
          {/* Al comprobar, la frase queda siempre bien escrita. */}
          {checked ? (
            correctAnswer
          ) : selected !== null ? (
            options[selected]
          ) : (
            <span className="sr-only">{t.exercise.blank}</span>
          )}
        </span>
        {after}
      </p>
      <div className="mt-6 space-y-3">
        {options.map((option, index) => (
          <DraggableOption
            key={option}
            enabled={!checked}
            wholeCard={fits}
            onDrag={(event, { offset }) => {
              scrollUpNearEdge(rootRef.current, event, offset.y);
              setOver(blankUnder(rootRef.current, event) !== undefined);
            }}
            onDrop={(event) => {
              setOver(false);
              if (blankUnder(rootRef.current, event) !== undefined) select(index);
            }}
          >
            <OptionButton
              label={option}
              selected={selected === index}
              isCorrect={index === correctIndex}
              checked={checked}
              grip
              onSelect={() => select(index)}
            />
          </DraggableOption>
        ))}
      </div>
    </div>
  );
}

interface DraggableOptionProps {
  enabled: boolean;
  wholeCard: boolean;
  onDrag: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  onDrop: (event: MouseEvent | TouchEvent | PointerEvent) => void;
  children: ReactNode;
}

/** Al soltarla, la opción vuelve a su sitio y la palabra queda en el hueco. */
function DraggableOption({ enabled, wholeCard, onDrag, onDrop, children }: DraggableOptionProps) {
  const grab = useGrab(wholeCard);
  return (
    <motion.div
      {...grab}
      drag={enabled}
      dragSnapToOrigin
      dragMomentum={false}
      dragTransition={SNAP_BACK}
      // Deja ver la frase, que es más estrecha que la tarjeta.
      whileDrag={{ ...DRAGGED, opacity: 0.75 }}
      onDrag={onDrag}
      onDragEnd={onDrop}
      className={`relative rounded-2xl select-none ${wholeCard ? 'touch-none' : ''}`}
    >
      {children}
    </motion.div>
  );
}
