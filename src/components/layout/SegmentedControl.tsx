/** Con `large`, la letra es mayor y cada opción ocupa según su texto. Si aun así no caben, pasan a otra fila. */
const SIZES = {
  normal: 'flex-1 px-2 text-sm',
  large: 'flex-auto px-1.5 text-base',
} as const;

interface SegmentedControlProps<Id extends string> {
  /** Para lectores de pantalla. */
  label: string;
  options: { id: Id; label: string }[];
  value: Id;
  onChange: (id: Id) => void;
  size?: keyof typeof SIZES;
}

/** Dos o tres opciones en una sola pieza, con una siempre elegida. */
export function SegmentedControl<Id extends string>(props: SegmentedControlProps<Id>) {
  const { label, options, value, onChange, size = 'normal' } = props;
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-2xl bg-stone-200/70 p-1">
      {options.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className={`min-h-11 rounded-xl leading-tight font-bold text-stone-600 aria-pressed:bg-white aria-pressed:text-amber-900 aria-pressed:shadow-sm ${SIZES[size]}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
