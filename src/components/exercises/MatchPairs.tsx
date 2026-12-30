import { motion } from 'framer-motion';
import { Check, Pointer, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { useRevealWhen } from '../../hooks/useRevealWhen';
import {
  INITIAL_MATCH,
  isSameTile,
  mixPairIds,
  tapTile,
  type Side,
  type TapResult,
  type Tile,
} from '../../lib/matchPairs';
import { MOVE_SPRING, NUDGE } from '../../lib/motion';
import type { MatchPairsExercise } from '../../types/lesson';
import type { ExerciseProps } from './types';

/** Cuánto se ven marcadas dos fichas que no van juntas. Tocar otra ficha no tiene que esperar. */
const MISMATCH_MS = 1000;

/** Con las clases enteras, para que lleguen al build. */
const ROW_SPANS: Record<number, string> = { 3: 'row-span-3', 4: 'row-span-4' };

/** Dos columnas de fichas que se emparejan con dos toques. Cada pareja se comprueba al momento. */
export function MatchPairs({ exercise, checked, onAttempt }: ExerciseProps<MatchPairsExercise>) {
  const { pairs } = exercise;
  const t = useMessages().exercise.match;
  const [state, setState] = useState(INITIAL_MATCH);
  /** Lo que pasó con el último toque. Su mensaje se queda hasta el siguiente, para leerlo con calma. */
  const [last, setLast] = useState<TapResult>();
  /** El panel de la explicación ocupa media pantalla: las parejas se juntan para que se sigan viendo todas. */
  const solvedRef = useRevealWhen<HTMLDivElement>(checked);
  const pairIds = pairs.map(({ id }) => id);
  const [mixedIds] = useState(() => mixPairIds(pairIds));
  const { matchedIds, selected, mismatch } = state;

  useEffect(() => {
    if (!mismatch) return;
    const timer = setTimeout(
      () =>
        setState((current) =>
          current.mismatch === mismatch ? { ...current, mismatch: undefined } : current,
        ),
      MISMATCH_MS,
    );
    return () => clearTimeout(timer);
  }, [mismatch]);

  const textOf = ({ side, id }: Tile) => pairs.find((pair) => pair.id === id)![side];

  function tap(tile: Tile) {
    const { state: next, result } = tapTile(state, tile);
    if (result === 'ignored') return;
    setState(next);
    setLast(result);
    if (result === 'selected') return;
    onAttempt(result === 'match', next.matchedIds.length === pairs.length);
  }

  function getStatus(tile: Tile): TileStatus {
    if (matchedIds.includes(tile.id)) return 'matched';
    if (isSameTile(selected, tile)) return 'selected';
    return mismatch?.some((other) => isSameTile(other, tile)) ? 'wrong' : 'idle';
  }

  const columns: { side: Side; ids: string[] }[] = [
    { side: 'left', ids: pairIds },
    // Al terminar, cada ficha queda enfrente de su pareja.
    { side: 'right', ids: checked ? pairIds : mixedIds },
  ];
  return (
    <>
      {/* Con sitio para dos líneas: si las fichas se movieran al cambiar el mensaje, el toque siguiente caería en otra. */}
      <p
        aria-live="polite"
        data-match-status
        className={checked ? 'sr-only' : 'mb-3 min-h-12 leading-snug text-stone-600'}
      >
        {last === undefined && t.help}
        {last === 'selected' && (
          <>
            {selected && <span className="sr-only">{t.label.selected(textOf(selected))}. </span>}
            {t.nowItsPair}
          </>
        )}
        {last === 'mismatch' && <strong className="text-rose-800">{t.wrong}</strong>}
        {last === 'match' && (
          <strong className="text-emerald-800">{t.progress(matchedIds.length, pairs.length)}</strong>
        )}
      </p>
      {/* Las dos columnas comparten filas: cada una mide lo que su texto más largo, y así caben más en pantalla. */}
      <div ref={solvedRef} className="grid scroll-my-4 grid-cols-2 gap-3">
        {columns.map(({ side, ids }) => (
          <div
            key={side}
            role="group"
            aria-label={t.columns[side]}
            className={`grid grid-rows-subgrid ${ROW_SPANS[pairs.length]}`}
          >
            {ids.map((id) => (
              <motion.div key={id} layout="position" transition={MOVE_SPRING}>
                <PairTile
                  text={textOf({ side, id })}
                  pairText={textOf({ side: side === 'left' ? 'right' : 'left', id })}
                  status={getStatus({ side, id })}
                  compact={checked}
                  onTap={() => tap({ side, id })}
                />
              </motion.div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

type TileStatus = 'idle' | 'selected' | 'matched' | 'wrong';

/** El icono dice lo mismo que el color. El borde mide siempre igual, para que el texto no se mueva. */
const TILE_STYLES = {
  idle: { tile: 'border-stone-300 bg-white active:translate-y-0.5', badge: '', Icon: null },
  selected: {
    tile: 'border-amber-500 bg-amber-100 ring-4 ring-amber-300',
    badge: 'bg-amber-700',
    Icon: Pointer,
  },
  matched: {
    tile: 'border-emerald-700 bg-emerald-100 text-emerald-950',
    badge: 'bg-emerald-700',
    Icon: Check,
  },
  wrong: { tile: 'border-dashed border-rose-700 bg-rose-50 text-rose-950', badge: 'bg-rose-700', Icon: X },
} as const satisfies Record<TileStatus, unknown>;

interface PairTileProps {
  text: string;
  pairText: string;
  status: TileStatus;
  /** Ya no se toca: solo se lee. */
  compact: boolean;
  onTap: () => void;
}

function PairTile({ text, pairText, status, compact, onTap }: PairTileProps) {
  const { label } = useMessages().exercise.match;
  const { tile, badge, Icon } = TILE_STYLES[status];
  return (
    <motion.button
      type="button"
      variants={NUDGE}
      initial={false}
      animate={status === 'wrong' ? 'wrong' : 'still'}
      // `aria-disabled` y no `disabled`: así quien usa el teclado no pierde el foco, y la ficha se sigue leyendo.
      aria-disabled={status === 'matched' || undefined}
      aria-pressed={status === 'selected'}
      aria-label={
        status === 'idle'
          ? undefined
          : status === 'matched'
            ? label.matched(text, pairText)
            : label[status](text)
      }
      data-tile={status}
      onClick={onTap}
      className={`relative flex size-full touch-manipulation items-center justify-center border-2 border-b-4 text-center select-none ${compact ? 'min-h-10 gap-1 px-1.5 py-1.5 text-base leading-tight' : 'min-h-14 px-2.5 py-3.5 text-lg leading-snug'} ${tile}`}
    >
      <span className={`min-w-0 wrap-break-word hyphens-auto ${compact ? 'flex-1' : ''}`}>{text}</span>
      {Icon && (
        <span
          aria-hidden
          className={`grid place-items-center rounded-full text-white ${compact ? 'size-5 shrink-0' : 'absolute -top-2.5 right-1 size-6'} ${badge}`}
        >
          <Icon className={compact ? 'size-3.5' : 'size-4'} strokeWidth={3} />
        </span>
      )}
    </motion.button>
  );
}
