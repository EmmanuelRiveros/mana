import { Square, Volume2 } from 'lucide-react';
import { useLanguage, useMessages } from '../../hooks/useLanguage';
import { useIsSpeaking } from '../../hooks/useSpeech';
import type { Narration } from '../../lib/narration';
import { speak, stopSpeaking } from '../../lib/speech';

interface SpeakButtonProps {
  narration: Narration;
  /** Qué se va a escuchar, para los lectores de pantalla. */
  label: string;
  /** Con texto al lado del icono, para donde está sola. En pantallas muy estrechas queda solo el icono. */
  caption?: boolean;
  className?: string;
}

const CAPTION =
  'flex h-11 min-w-11 items-center justify-center gap-1.5 border-2 px-3 text-sm font-bold max-[22.4rem]:px-0';

/** Lee un texto en voz alta. Mientras suena, otro toque lo detiene. */
export function SpeakButton({ narration, label, caption, className = '' }: SpeakButtonProps) {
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
      className={`shrink-0 rounded-full ${caption ? CAPTION : 'grid size-11 place-items-center'} ${isSpeaking ? 'border-amber-600 bg-amber-400 text-stone-900' : caption ? 'border-current/40 bg-white/60 hover:bg-white' : 'opacity-70 hover:bg-black/5 hover:opacity-100'} ${className}`}
    >
      {isSpeaking ? (
        <Square aria-hidden className="size-4 fill-current motion-safe:animate-pulse" />
      ) : (
        <Volume2 aria-hidden className="size-5" />
      )}
      {caption && (
        <span className="max-[22.4rem]:hidden">{isSpeaking ? t.speech.stopShort : t.speech.listen}</span>
      )}
    </button>
  );
}
