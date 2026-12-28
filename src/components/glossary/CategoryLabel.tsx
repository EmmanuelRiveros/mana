import { KeyRound, MapPin, ScrollText, type LucideIcon } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import type { GlossaryCategory } from '../../types/glossary';

/** Las clases van enteras: Tailwind no encontraría las que se armen con el nombre del color. */
const STYLES: Record<GlossaryCategory, { Icon: LucideIcon; className: string }> = {
  place: { Icon: MapPin, className: 'bg-sky-100 text-sky-900' },
  term: { Icon: KeyRound, className: 'bg-amber-100 text-amber-900' },
  note: { Icon: ScrollText, className: 'bg-violet-100 text-violet-900' },
};

/** Etiqueta con el tipo de la entrada: «Lugar», «Palabra clave» o «Nota histórica». */
export function CategoryLabel({ category }: { category: GlossaryCategory }) {
  const t = useMessages();
  const { Icon, className } = STYLES[category];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-bold ${className}`}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      {t.glossary.category[category]}
    </span>
  );
}
