import { useMessages } from '../../hooks/useLanguage';
import { Mascot } from '../Mascot';

/** Saludo que solo aparece sin racha: da la bienvenida la primera vez y después invita a volver. */
export function StreakGreeting({ isNew }: { isNew: boolean }) {
  const t = useMessages();
  return (
    <div className="flex items-center gap-4">
      <Mascot mood={isNew ? 'neutral' : 'resting'} className="size-18" />
      <p className="leading-snug">
        <strong className="block">{isNew ? t.greeting.welcome : t.greeting.paused}</strong>
        {isNew ? t.greeting.welcomeDetail : t.greeting.pausedDetail}
      </p>
    </div>
  );
}
