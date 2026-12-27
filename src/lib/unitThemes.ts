export interface UnitTheme {
  header: string;
  node: string;
  halo: string;
  label: string;
}

/**
 * Clases de cada `colorTheme`. Van escritas enteras porque Tailwind solo genera las que encuentra
 * literalmente en el código: con `bg-${color}-700` no existirían en el build.
 */
export const UNIT_THEMES: Record<string, UnitTheme> = {
  amber: {
    header: 'bg-amber-700 border-amber-900',
    node: 'bg-amber-700 border-amber-900 text-white',
    halo: 'bg-amber-200',
    label: 'text-amber-800',
  },
  emerald: {
    header: 'bg-emerald-700 border-emerald-900',
    node: 'bg-emerald-700 border-emerald-900 text-white',
    halo: 'bg-emerald-200',
    label: 'text-emerald-800',
  },
  indigo: {
    header: 'bg-indigo-700 border-indigo-900',
    node: 'bg-indigo-700 border-indigo-900 text-white',
    halo: 'bg-indigo-200',
    label: 'text-indigo-800',
  },
  sky: {
    header: 'bg-sky-700 border-sky-900',
    node: 'bg-sky-700 border-sky-900 text-white',
    halo: 'bg-sky-200',
    label: 'text-sky-800',
  },
  rose: {
    header: 'bg-rose-700 border-rose-900',
    node: 'bg-rose-700 border-rose-900 text-white',
    halo: 'bg-rose-200',
    label: 'text-rose-800',
  },
  teal: {
    header: 'bg-teal-700 border-teal-900',
    node: 'bg-teal-700 border-teal-900 text-white',
    halo: 'bg-teal-200',
    label: 'text-teal-800',
  },
  violet: {
    header: 'bg-violet-700 border-violet-900',
    node: 'bg-violet-700 border-violet-900 text-white',
    halo: 'bg-violet-200',
    label: 'text-violet-800',
  },
};

/** `npm run check:data` avisa si un tema no existe. El respaldo evita que la app se rompa si aun así llega uno. */
export function getUnitTheme(colorTheme: string): UnitTheme {
  return UNIT_THEMES[colorTheme] ?? UNIT_THEMES.amber;
}
