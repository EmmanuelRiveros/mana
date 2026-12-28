interface SegmentedControlProps<Id extends string> {
  /** Para lectores de pantalla. */
  label: string;
  options: { id: Id; label: string }[];
  value: Id;
  onChange: (id: Id) => void;
}

/** Dos o tres opciones en una sola pieza, con una siempre elegida. */
export function SegmentedControl<Id extends string>(props: SegmentedControlProps<Id>) {
  const { label, options, value, onChange } = props;
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-2xl bg-stone-200/70 p-1">
      {options.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className="min-h-11 flex-1 rounded-xl px-2 text-sm leading-tight font-bold text-stone-600 aria-pressed:bg-white aria-pressed:text-amber-900 aria-pressed:shadow-sm"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
