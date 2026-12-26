import { CONTENT, type Content } from '../data';
import { matchLanguage, MESSAGES, type Language, type Messages } from '../i18n';
import { useSettingsStore } from '../store/useSettingsStore';

/** El idioma elegido en Ajustes o, si no se ha elegido ninguno, el del dispositivo. */
export function useLanguage(): Language {
  return useSettingsStore((settings) => settings.language) ?? matchLanguage(navigator.languages);
}

/** Textos de la interfaz en el idioma actual. */
export function useMessages(): Messages {
  return MESSAGES[useLanguage()];
}

/** Lecciones, versículos, logros y créditos en el idioma actual. */
export function useContent(): Content {
  return CONTENT[useLanguage()];
}
