import { en } from './en';
import { es, type Messages } from './es';
import { pt } from './pt';

export const LANGUAGES = ['es', 'en', 'pt'] as const;
export type Language = (typeof LANGUAGES)[number];

/**
 * El primer idioma de la persona que tenga la app, según el orden de su dispositivo. Si no tiene ninguno, español.
 * Ej. con ["fr-FR", "en-GB", "es"] es inglés.
 */
export function matchLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const match = LANGUAGES.find((language) => tag.toLowerCase().split('-')[0] === language);
    if (match) return match;
  }
  return 'es';
}

/** Cada idioma se muestra con su propio nombre, para encontrarlo aunque no se entienda el actual. */
export const LANGUAGE_NAMES: Record<Language, string> = { es: 'Español', en: 'English', pt: 'Português' };

export const MESSAGES: Record<Language, Messages> = { es, en, pt };
export type { Messages };
