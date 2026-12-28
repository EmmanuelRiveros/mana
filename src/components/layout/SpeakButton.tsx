import { Square, Volume2 } from 'lucide-react';
import { useLanguage, useMessages } from '../../hooks/useLanguage';
import { useIsSpeaking } from '../../hooks/useSpeech';
import type { Narration } from '../../lib/narration';
import { speak, stopSpeaking } from '../../lib/speech';

interface SpeakButtonProps {
  narration: Narration;
  /** Qué se va a escuchar, para los lectores de pantalla. */
  label: string;
  className?: string;
}

/** Lee un texto en voz alta. Mientras suena, otro toque lo detiene. */
export function SpeakButton({ narration, label, className = '' }: SpeakButtonProps) {
  const t = useMessages();
  const language = useLanguage();
  const isSpeaking = useIsSpeaking(narration.key);
  return (
    <button
      type="button"
      aria-label={isSpeaking ? t.speech.stop : label}
      onClick={() => {
        if (isSpeaking) stopSpeaking();
        else void speak(narration.key, narration.text, language);
      }}
      className={`grid size-11 shrink-0 place-items-center rounded-full ${isSpeaking ? 'bg-amber-400 text-stone-900' : 'opacity-70 hover:bg-black/5 hover:opacity-100'} ${className}`}
    >
      {isSpeaking ? (
        <Square aria-hidden className="size-4 fill-current motion-safe:animate-pulse" />
      ) : (
        <Volume2 aria-hidden className="size-5" />
      )}
    </button>
  );
}
