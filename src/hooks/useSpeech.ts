import { useEffect, useSyncExternalStore } from 'react';
import type { Language } from '../i18n';
import type { Narration } from '../lib/narration';
import { getSpeakingKey, speak, stopSpeaking, subscribeToSpeech } from '../lib/speech';

/** Si se está leyendo el texto con esa clave. */
export function useIsSpeaking(key: string) {
  return useSyncExternalStore(subscribeToSpeech, () => getSpeakingKey() === key);
}

/** Detiene la lectura al salir de una pantalla (cuando cambia `screen`) o al dejar la app en segundo plano. */
export function useStopSpeaking(screen: unknown) {
  useEffect(() => stopSpeaking, [screen]);
  useEffect(() => {
    const stopIfHidden = () => document.hidden && stopSpeaking();
    document.addEventListener('visibilitychange', stopIfHidden);
    return () => document.removeEventListener('visibilitychange', stopIfHidden);
  }, []);
}

/** Lee varios textos seguidos. Si se detiene uno, no sigue con los demás. */
export async function speakAll(narrations: Narration[], language: Language) {
  for (const { key, text } of narrations) {
    if (!(await speak(key, text, language))) return;
  }
}
