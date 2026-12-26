import { Heart, Plus } from 'lucide-react';
import { useHearts } from '../../hooks/useHearts';
import { useMessages } from '../../hooks/useLanguage';
import { MAX_HEARTS } from '../../lib/progress';
import { Bump } from './Bump';

interface HeartStatProps {
  /** Si se indica y falta alguna vida, al tocarlas empieza la práctica para recuperar una. */
  onPractice?: () => void;
}

/** Vidas, con una cuenta atrás discreta mientras falte alguna. */
export function HeartStat({ onPractice }: HeartStatProps) {
  const { hearts, countdown } = useHearts();
  const t = useMessages();
  const label = t.hud.hearts(hearts, MAX_HEARTS);
  const minutes = countdown?.split(':')[0];
  const canPractice = onPractice !== undefined && hearts < MAX_HEARTS;
  const content = (
    <>
      <Bump value={hearts}>
        <Heart
          aria-hidden
          className={`size-6 ${hearts > 0 ? 'fill-rose-500 text-rose-600' : 'fill-stone-300 text-stone-400'}`}
        />
      </Bump>
      <span aria-hidden>{hearts}</span>
      {countdown && (
        <span aria-hidden className="text-sm font-normal text-stone-600 tabular-nums">
          {countdown}
        </span>
      )}
      <span className="sr-only">
        {label}
        {countdown && `. ${t.hud.nextHeart(`${minutes} min`)}`}
        {canPractice && `. ${t.hud.recoverHeart}`}
      </span>
    </>
  );
  const style = 'flex items-center gap-1.5 text-lg font-bold';

  if (canPractice) {
    return (
      <button
        type="button"
        onClick={onPractice}
        title={t.hud.recoverHeart}
        className={`${style} -my-1 -ml-2 min-h-11 border-2 border-rose-200 bg-rose-50 px-2 active:translate-y-0.5`}
      >
        {content}
        <Plus aria-hidden className="size-4 text-rose-700" strokeWidth={3} />
      </button>
    );
  }
  return (
    <div className={style} title={countdown ? t.hud.nextHeart(countdown) : label}>
      {content}
    </div>
  );
}
