import { formatCountdown } from '../lib/date';
import { getHearts, getNextHeartMs } from '../lib/progress';
import { useProgressStore } from '../store/useProgressStore';
import { useNow } from './useNow';

/** Vidas actuales y cuenta atrás de la siguiente, como "24:12". Con todas las vidas, `countdown` es null. */
export function useHearts(): { hearts: number; countdown: string | null } {
  const progress = useProgressStore();
  const now = useNow(1000);
  const remaining = getNextHeartMs(progress, now);
  return {
    hearts: getHearts(progress, now),
    countdown: remaining === null ? null : formatCountdown(remaining),
  };
}
