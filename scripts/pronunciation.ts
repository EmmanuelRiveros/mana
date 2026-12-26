import type { Language } from '../src/i18n';

/**
 * Cómo escribir algunas palabras o frases para que la voz las pronuncie bien. Solo cambia el texto que se envía a la voz:
 * lo que se ve en la app sigue saliendo de src/data/. Distingue mayúsculas y solo cambia palabras enteras.
 */
export const PRONUNCIATION: Record<Language, Record<string, string>> = {
  es: { Horeb: 'Oreb', Rahab: 'Raáb', 'Mito o realidad': 'Mito, o realidad' },
  en: {},
  pt: { 'Mito ou verdade': 'Mito, ou verdade' },
};

/** El texto tal como se envía a la voz: con las palabras de `PRONUNCIATION` cambiadas y sin comillas. */
export function toSpokenText(text: string, language: Language) {
  return Object.entries(PRONUNCIATION[language])
    .reduce(
      (spoken, [word, sound]) =>
        spoken.replace(new RegExp(`(?<![\\p{L}\\d])${word}(?![\\p{L}\\d])`, 'gu'), sound),
      text,
    )
    .replace(/[“”«»"]/g, '');
}
