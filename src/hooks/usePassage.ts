import { useEffect, useState } from 'react';
import { findPassage, loadPassages } from '../lib/passages';
import type { Passage } from '../types/passage';
import { useLanguage } from './useLanguage';

export type PassageState =
  | { status: 'loading' }
  | { status: 'ready'; passage: Passage }
  /** El archivo está, pero no tiene esa cita. */
  | { status: 'missing' }
  /** No se pudo descargar. */
  | { status: 'failed' };

/** El pasaje de una cita, que se busca al mostrarla para que abra al momento. `retry` lo intenta otra vez. */
export function usePassage(reference: string): { state: PassageState; retry: () => void } {
  const language = useLanguage();
  const [state, setState] = useState<PassageState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let isCurrent = true;
    const update = (next: PassageState) => isCurrent && setState(next);
    update({ status: 'loading' });
    loadPassages(language).then(
      (passages) => {
        const passage = findPassage(passages, reference, language);
        update(passage ? { status: 'ready', passage } : { status: 'missing' });
      },
      () => update({ status: 'failed' }),
    );
    return () => void (isCurrent = false);
  }, [reference, language, attempt]);
  return { state, retry: () => setAttempt(attempt + 1) };
}
