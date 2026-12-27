import { motion } from 'framer-motion';
import { useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { useRevealWhen } from '../../hooks/useRevealWhen';
import { MOVE_SPRING } from '../../lib/motion';
import { findNearMiss } from '../../lib/nearMiss';
import type { TimelineOrderExercise } from '../../types/lesson';
import type { ExerciseProps } from './types';

const CARD =
  'flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-3 py-3 text-left text-lg leading-snug';
const NUMBER = 'grid size-8 shrink-0 place-items-center rounded-full font-bold';

export function TimelineOrder({
  exercise,
  checked,
  flaggedIds,
  onAnswer,
}: ExerciseProps<TimelineOrderExercise>) {
  const { events, correctOrderIds } = exercise;
  const t = useMessages();
  /** Ids en el orden en que se han tocado. */
  const [order, setOrder] = useState<string[]>([]);
  const hasMistakes = checked && correctOrderIds.some((id, index) => order[index] !== id);
  const headingRef = useRevealWhen<HTMLHeadingElement>(hasMistakes);
  /** El aviso reduce el alto de la lista: se desplaza lo justo para que la última tarjeta siga a la vista. */
  const listRef = useRevealWhen<HTMLOListElement>(flaggedIds.length > 0, 'end');
  /** Va después: si no caben todas, lo primero es ver la tarjeta resaltada. */
  const flaggedRef = useRevealWhen<HTMLLIElement>(flaggedIds.length > 0);

  /** Los elegidos suben en su orden. Al comprobar, todos se recolocan en el orden correcto. */
  const pendingIds = events.map((event) => event.id).filter((id) => !order.includes(id));
  const visibleIds = checked ? correctOrderIds : [...order, ...pendingIds];

  function toggle(id: string) {
    const next = order.includes(id) ? order.filter((other) => other !== id) : [...order, id];
    setOrder(next);
    onAnswer(
      next.length === events.length ? next.every((other, index) => other === correctOrderIds[index]) : null,
      findNearMiss(next, correctOrderIds),
    );
  }

  return (
    <>
      {!checked && <p className="mb-4 text-stone-600">{t.exercise.timelineHelp}</p>}
      {hasMistakes && (
        <h3 ref={headingRef} className="mb-3 scroll-my-4 font-bold text-emerald-800">
          {t.exercise.correctOrder}
        </h3>
      )}
      <ol ref={listRef} className="scroll-my-4 space-y-3">
        {visibleIds.map((id, index) => {
          const label = events.find((event) => event.id === id)?.label ?? '';
          const given = order.indexOf(id);
          return (
            // Se anima lo de dentro: el `li` ya está en su sitio final, y así se puede desplazar la pantalla hasta él.
            <li key={id} ref={id === flaggedIds[0] ? flaggedRef : undefined} className="scroll-my-4">
              <motion.div
                layout="position"
                transition={MOVE_SPRING}
                // La última elegida pasa por encima de las demás mientras sube a su puesto.
                className={!checked && given === order.length - 1 ? 'relative z-10' : 'relative'}
              >
                {checked ? (
                  <SolutionCard label={label} position={index} given={given} />
                ) : (
                  <EventButton
                    label={label}
                    position={given}
                    flagged={flaggedIds.includes(id)}
                    onToggle={() => toggle(id)}
                  />
                )}
              </motion.div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

interface EventButtonProps {
  label: string;
  /** Puesto elegido, desde 0, o -1 si aún no se ha tocado. */
  position: number;
  flagged: boolean;
  onToggle: () => void;
}

function EventButton({ label, position, flagged, onToggle }: EventButtonProps) {
  const chosen = position >= 0;
  const t = useMessages();
  return (
    <motion.button
      type="button"
      animate={{ scale: chosen ? [1, 1.07, 1] : 1 }}
      transition={{ duration: 0.4 }}
      aria-pressed={chosen}
      data-flagged={flagged || undefined}
      onClick={onToggle}
      className={`${CARD} border-b-4 active:mb-0.5 active:translate-y-0.5 active:border-b-2 ${chosen ? 'border-amber-500 bg-amber-100' : 'border-stone-300 bg-white'} ${flagged ? 'ring-4 ring-amber-600 motion-safe:animate-flag' : ''}`}
    >
      <span
        className={`${NUMBER} border-2 ${chosen ? 'border-amber-700 bg-amber-700 text-white' : 'border-dashed border-stone-300'}`}
      >
        {chosen && position + 1}
      </span>
      <span>
        {label}
        {flagged && <span className="sr-only"> ({t.exercise.misplaced})</span>}
      </span>
    </motion.button>
  );
}

/** Un suceso en su puesto correcto. Solo va en rojo el puesto equivocado que se le dio. */
function SolutionCard({ label, position, given }: { label: string; position: number; given: number }) {
  const isCorrect = given === position;
  const t = useMessages();
  return (
    <div
      className={`${CARD} ${isCorrect ? 'border-emerald-700 bg-emerald-100' : 'border-stone-300 bg-white'}`}
    >
      <span className={`${NUMBER} bg-emerald-700 text-white`}>{position + 1}</span>
      <span>
        {label}
        {!isCorrect && (
          <span className="block text-sm font-bold text-rose-700">{t.exercise.givenPosition(given + 1)}</span>
        )}
      </span>
    </div>
  );
}
