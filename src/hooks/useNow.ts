import { useEffect, useState } from 'react';

/** Hora actual. Se actualiza cada `intervalMs` y al volver a la app, para cambiar de día y recuperar vidas. */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = setInterval(update, intervalMs);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [intervalMs]);

  return now;
}
