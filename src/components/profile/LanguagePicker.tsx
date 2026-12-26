import { Languages } from 'lucide-react';
import { useLanguage, useMessages } from '../../hooks/useLanguage';
import { LANGUAGE_NAMES, LANGUAGES } from '../../i18n';
import { useSettingsStore } from '../../store/useSettingsStore';

/** Cambia el idioma de toda la app al momento. El progreso es el mismo en todos. */
export function LanguagePicker() {
  const setLanguage = useSettingsStore((settings) => settings.setLanguage);
  const language = useLanguage();
  const t = useMessages();
  return (
    <fieldset className="rounded-2xl border-2 border-b-4 border-stone-300 bg-white px-4 pt-3 pb-4">
      <legend className="sr-only">{t.settings.language}</legend>
      <p aria-hidden className="flex items-center gap-3 font-bold">
        <Languages className="size-6 text-stone-600" />
        {t.settings.language}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {LANGUAGES.map((id) => (
          <label
            key={id}
            lang={id}
            className="relative grid min-h-12 cursor-pointer place-items-center rounded-xl border-2 border-stone-200 px-2 font-bold text-stone-600 has-checked:border-amber-500 has-checked:bg-amber-100 has-checked:text-amber-900 has-focus-visible:ring-2 has-focus-visible:ring-amber-500"
          >
            <input
              type="radio"
              name="language"
              value={id}
              checked={id === language}
              onChange={() => setLanguage(id)}
              className="sr-only"
            />
            {LANGUAGE_NAMES[id]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
