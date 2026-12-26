import { useHearts } from '../../hooks/useHearts';
import { useMessages } from '../../hooks/useLanguage';
import { Button } from '../layout/Button';
import { Modal } from '../layout/Modal';
import { Mascot } from '../Mascot';

interface NoHeartsDialogProps {
  onStart: () => void;
  onPractice: () => void;
  onClose: () => void;
}

/** Aviso al empezar algo nuevo sin vidas. Cuando se recupera una, deja comenzar sin volver al mapa. */
export function NoHeartsDialog({ onStart, onPractice, onClose }: NoHeartsDialogProps) {
  const { hearts, countdown } = useHearts();
  const t = useMessages();

  if (hearts > 0) {
    return (
      <Modal title={t.noHearts.recoveredTitle} onClose={onClose}>
        <Mascot mood="celebrate" className="mx-auto size-24" />
        <Button onClick={onStart}>{t.noHearts.start}</Button>
      </Modal>
    );
  }

  return (
    <Modal title={t.noHearts.title} onClose={onClose}>
      <div className="flex items-center gap-4 rounded-2xl border-2 border-stone-200 bg-white p-4 short:py-1">
        <Mascot mood="resting" className="size-20 short:size-14" />
        <p>
          {t.noHearts.next}
          <span className="block text-3xl font-bold tabular-nums">{countdown}</span>
        </p>
      </div>
      <p>{t.noHearts.detail}</p>
      <div className="flex flex-col gap-4 short:flex-row">
        <Button className="short:px-2" onClick={onPractice}>
          {t.noHearts.practice}
        </Button>
        <Button tone="neutral" onClick={onClose}>
          {t.noHearts.close}
        </Button>
      </div>
    </Modal>
  );
}
