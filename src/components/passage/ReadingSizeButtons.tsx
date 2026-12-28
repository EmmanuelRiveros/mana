import { useMessages } from '../../hooks/useLanguage';
import { READING_SIZES, useSettingsStore } from '../../store/useSettingsStore';

/** «A−» y «A+»: cambian el tamaño de la lectura, que se recuerda. */
export function ReadingSizeButtons() {
  const t = useMessages();
  const { readingSize, setReadingSize } = useSettingsStore();
  const index = Math.max(0, READING_SIZES.indexOf(readingSize));
  const buttons = [
    { label: t.passage.smaller, text: 'A−', size: 'text-sm', next: READING_SIZES[index - 1] },
    { label: t.passage.larger, text: 'A+', size: 'text-lg', next: READING_SIZES[index + 1] },
  ];
  return (
    <div className="flex shrink-0">
      {buttons.map(({ label, text, size, next }) => (
        <button
          key={text}
          type="button"
          aria-label={label}
          // `aria-disabled` y no `disabled`: al llegar al tope no se pierde el foco.
          aria-disabled={next === undefined || undefined}
          onClick={() => next && setReadingSize(next)}
          className={`grid size-11 place-items-center font-bold text-stone-600 not-aria-disabled:hover:bg-stone-100 aria-disabled:opacity-35 ${size}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
