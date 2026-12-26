/** Fecha local del dispositivo como AAAA-MM-DD. No usa toISOString() porque esa función pasa la hora a UTC. */
export function toDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Número de día consecutivo de una fecha AAAA-MM-DD. Sirve para contar días sin que afecte el cambio de hora. */
export function toDayNumber(dateKey: string): number {
  const [year, month, day] = dateKey.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

/** Tiempo restante como minutos y segundos. Ej. "24:12" o "0:05". */
export function formatCountdown(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
