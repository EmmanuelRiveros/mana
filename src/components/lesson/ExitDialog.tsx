import { useMessages } from '../../hooks/useLanguage';
import { Button } from '../layout/Button';
import { Modal } from '../layout/Modal';

interface ExitDialogProps {
  onStay: () => void;
  onExit: () => void;
}

export function ExitDialog({ onStay, onExit }: ExitDialogProps) {
  const t = useMessages();
  return (
    <Modal title={t.exit.title} onClose={onStay}>
      <p>{t.exit.detail}</p>
      <Button onClick={onStay}>{t.exit.stay}</Button>
      <Button tone="neutral" onClick={onExit}>
        {t.exit.confirm}
      </Button>
    </Modal>
  );
}
