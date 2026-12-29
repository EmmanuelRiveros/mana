import { motion, Reorder } from 'framer-motion';
import { ArrowLeftRight, ArrowUpDown } from 'lucide-react';
import { useState, type ReactNode, type Ref } from 'react';
import { useFits } from '../../hooks/useFits';
import { useGrab } from '../../hooks/useGrab';
import { useMessages } from '../../hooks/useLanguage';
import { useRevealWhen } from '../../hooks/useRevealWhen';
import { DRAGGED, MOVE_SPRING, SNAP_BACK } from '../../lib/motion';
import { findNearMiss, type NearMissKind } from '../../lib/nearMiss';
import type { TimelineOrderExercise } from '../../types/lesson';
import { Grip } from './Grip';
import type { ExerciseProps } from './types';

const CARD =
  'flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-3 py-3 text-left text-lg leading-snug';
const NUMBER = 'grid size-8 shrink-0 place-items-center rounded-full font-bold';

export function TimelineOrder({
  exercise,
  checked,
  warning,
  onAnswer,
}: ExerciseProps<TimelineOrderExercise>) {
  const { events, correctOrderIds } = exercise;
  const t = useMessages();
  const flaggedIds = warning?.flaggedIds ?? [];
  /** Ids de los sucesos ya puestos, en su orden. Al arrastrar uno se ponen todos, tal como quedan en la lista. */
  const [order, setOrder] = useState<string[]>([]);
  /**
   * Todos los ids en el orden en que se ven. Al tocar una tarjeta solo cambia su número: si se movieran, el toque
   * siguiente caería en otra. Se recolocan cuando ya están todas puestas.
   */
  const [layout, setLayout] = useState(() => events.map((event) => event.id));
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

  /** Al comprobar, todos se recolocan en el orden correcto. */
  const visibleIds = checked ? correctOrderIds : (preview ?? layout);
  const shownOrder = preview ?? order;

  function toggle(id: string) {
    setRaisedId(id);
    update(order.includes(id) ? order.filter((other) => other !== id) : [...order, id]);
  }

  function drop() {
    setPreview(undefined);
    // Si vuelve a su sitio, no ha cambiado nada.
    if (preview?.some((id, index) => id !== layout[index])) update(preview);
  }

  function update(next: string[]) {
    const complete = next.length === events.length;
    setOrder(next);
    if (complete) setLayout(next);
    onAnswer(
      complete ? next.every((other, index) => other === correctOrderIds[index]) : null,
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
                  warned={warning !== undefined}
                  flag={flaggedIds.includes(id) ? warning?.kind : undefined}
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

/** Qué hacer con una tarjeta marcada. El icono y el texto lo dicen también a quien no distingue los colores. */
const FLAG_ICONS = { swap: ArrowLeftRight, move_one: ArrowUpDown } satisfies Record<NearMissKind, unknown>;

const EVENT_STYLES = {
  pending: { card: 'border-stone-300 bg-white', number: 'border-dashed border-stone-300' },
  chosen: { card: 'border-amber-500 bg-amber-100', number: 'border-amber-700 bg-amber-700 text-white' },
  /** Elegida, pero sin color: durante el aviso solo destacan las marcadas. */
  neutral: { card: 'border-stone-300 bg-white', number: 'border-stone-600 bg-stone-600 text-white' },
  /** La barra de la izquierda es borde: el relleno baja lo mismo, para que el texto no se mueva. */
  flagged: {
    card: 'border-orange-700 border-l-8 bg-orange-100 pl-1.5 ring-4 ring-orange-400 motion-safe:animate-flag',
    number: 'border-orange-800 bg-orange-800 text-white',
  },
};

interface EventButtonProps {
  label: string;
  /** Puesto elegido, desde 0, o -1 si aún no se ha tocado. */
  position: number;
  /** Está a la vista el aviso «¡Casi lo tienes!». */
  warned: boolean;
  /** Presente si el aviso pide mover esta tarjeta. */
  flag?: NearMissKind;
  onToggle: () => void;
}

function EventButton({ label, position, warned, flag, onToggle }: EventButtonProps) {
  const chosen = position >= 0;
  const t = useMessages();
  const FlagIcon = flag && FLAG_ICONS[flag];
  const style = EVENT_STYLES[flag ? 'flagged' : !chosen ? 'pending' : warned ? 'neutral' : 'chosen'];
  return (
    <motion.button
      type="button"
      animate={{ scale: chosen ? [1, 1.07, 1] : 1 }}
      transition={{ duration: 0.4 }}
      aria-pressed={chosen}
      aria-label={flag && t.exercise.flagLabel[flag](position + 1, label)}
      data-flagged={flag}
      onClick={onToggle}
      className={`${CARD} border-b-4 active:mb-0.5 active:translate-y-0.5 active:border-b-2 ${style.card}`}
    >
      <span className={`${NUMBER} border-2 ${style.number}`}>{chosen && position + 1}</span>
      <span>
        {label}
        {flag && FlagIcon && (
          <span
            data-flag-tag
            className="mt-1.5 flex w-fit items-center gap-1.5 rounded-full bg-orange-800 px-2.5 py-1 text-sm leading-none font-bold text-white"
          >
            <FlagIcon aria-hidden className="size-4 shrink-0" strokeWidth={2.5} />
            {t.exercise.flag[flag]}
          </span>
        )}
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
