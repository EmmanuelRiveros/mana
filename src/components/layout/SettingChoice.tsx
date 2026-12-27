import type { LucideIcon } from 'lucide-react';

interface SettingChoiceProps<T extends string | number> {
  icon: LucideIcon;
  label: string;
  /** Agrupa las opciones. Tiene que ser distinto en cada ajuste. */
  name: string;
  /** `lang` es el idioma de la etiqueta, si no es el de la app. */
  options: { value: T; label: string; lang?: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Ajuste con unas pocas opciones, todas a la vista. */
export function SettingChoice<T extends string | number>({
  icon: Icon,
  label,
  name,
  options,
  value,
  onChange,
}: SettingChoiceProps<T>) {
  return (
    <fieldset className="rounded-2xl border-2 border-b-4 border-stone-300 bg-white px-4 pt-3 pb-4">
      <legend className="sr-only">{label}</legend>
      <p aria-hidden className="flex items-center gap-3 font-bold">
        <Icon className="size-6 text-stone-600" />
        {label}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            lang={option.lang}
            className="relative grid min-h-12 cursor-pointer place-items-center rounded-xl border-2 border-stone-200 px-1 font-bold text-stone-600 has-checked:border-amber-500 has-checked:bg-amber-100 has-checked:text-amber-900 has-focus-visible:ring-2 has-focus-visible:ring-amber-500"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
