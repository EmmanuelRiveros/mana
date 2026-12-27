import { motion, Reorder } from 'framer-motion';
import { useState, type ReactNode, type Ref } from 'react';
import { useFits } from '../../hooks/useFits';
import { useGrab } from '../../hooks/useGrab';
import { useMessages } from '../../hooks/useLanguage';
import { useRevealWhen } from '../../hooks/useRevealWhen';
import { DRAGGED, MOVE_SPRING, SNAP_BACK } from '../../lib/motion';
import { findNearMiss } from '../../lib/nearMiss';
import type { TimelineOrderExercise } from '../../types/lesson';
import { Grip } from './Grip';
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
  /** Ids de los sucesos ya puestos, en su orden. Al arrastrar uno se ponen todos, tal como quedan en la lista. */
  const [order, setOrder] = useState<string[]>([]);
  /** Todos los ids tal como se ven mientras se arrastra. Hasta soltar, la respuesta no cambia. */
  const [preview, setPreview] = useState<string[]>();
  /** Lo último que se movió pasa por encima de las demás tarjetas. */
  const [raisedId, setRaisedId] = useState<string>();
  const hasMistakes = checked && correctOrderIds.some((id, index) => order[index] !== id);
  const headingRef = useRevealWhen<HTMLHeadingElement>(hasMistakes);
  /** El aviso reduce el alto de la lista: se desplaza lo justo para que la última tarjeta siga a la vista. */
  const listRef = useRevealWhen<HTMLOListElement>(flaggedIds.length > 0, 'end');
  const fits = useFits(listRef);
  /** Va después: si no caben todas, lo primero es ver la tarjeta resaltada. */
  const flaggedRef = useRevealWhen<HTMLLIElement>(flaggedIds.length > 0);

  /** Los elegidos suben en su orden. Al comprobar, todos se recolocan en el orden correcto. */
  const pendingIds = events.map((event) => event.id).filter((id) => !order.includes(id));
  const visibleIds = checked ? correctOrderIds : (preview ?? [...order, ...pendingIds]);
  const shownOrder = preview ?? order;

  function toggle(id: string) {
    setRaisedId(id);
    update(order.includes(id) ? order.filter((other) => other !== id) : [...order, id]);
  }

  function drop() {
    setPreview(undefined);
    // Si vuelve a su sitio, no ha cambiado nada.
    if (preview?.some((id, index) => id !== [...order, ...pendingIds][index])) update(preview);
  }

  function update(next: string[]) {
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
      <Reorder.Group
        as="ol"
        axis="y"
        ref={listRef}
        values={visibleIds}
        onReorder={setPreview}
        className="scroll-my-4 space-y-3"
      >
        {visibleIds.map((id, index) => {
          const label = events.find((event) => event.id === id)?.label ?? '';
          const given = shownOrder.indexOf(id);
          return (
            <EventItem
              key={id}
              id={id}
              ref={id === flaggedIds[0] ? flaggedRef : undefined}
              enabled={!checked}
              wholeCard={fits}
              raised={raisedId === id}
              onGrab={() => setRaisedId(id)}
              onDrop={drop}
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
            </EventItem>
          );
        })}
      </Reorder.Group>
    </>
  );
}

interface EventItemProps {
  id: string;
  ref?: Ref<HTMLLIElement>;
  enabled: boolean;
  wholeCard: boolean;
  raised: boolean;
  onGrab: () => void;
  onDrop: () => void;
  children: ReactNode;
}

function EventItem({ id, ref, enabled, wholeCard, raised, onGrab, onDrop, children }: EventItemProps) {
  const { onDragStart, ...grab } = useGrab(wholeCard);
  return (
    // Se mueve lo de dentro: el `li` ya está en su sitio final, y así se puede desplazar la pantalla hasta él.
    <li ref={ref} className={`relative scroll-my-4 ${raised ? 'z-10' : ''}`}>
      <Reorder.Item
        as="div"
        value={id}
        layout="position"
        transition={MOVE_SPRING}
        {...grab}
        drag={enabled ? 'y' : false}
        dragMomentum={false}
        dragTransition={SNAP_BACK}
        whileDrag={{ boxShadow: DRAGGED.boxShadow }}
        onDragStart={() => {
          onDragStart();
          onGrab();
        }}
        onDragEnd={onDrop}
        // El foco va al botón de dentro, con el que también se ordena desde el teclado.
        tabIndex={undefined}
        className={`rounded-2xl select-none ${enabled && wholeCard ? 'touch-none' : ''}`}
      >
        {children}
      </Reorder.Item>
    </li>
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
      <Grip />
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
