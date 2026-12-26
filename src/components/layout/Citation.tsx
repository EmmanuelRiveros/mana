import { useContent } from '../../hooks/useLanguage';

/** Referencia con la versión de la Biblia. Ej. "Éxodo 3:12 (VBL)". */
export function Citation({ reference }: { reference: string }) {
  const { bible } = useContent().about;
  return `${reference} (${bible.abbreviation})`;
}
