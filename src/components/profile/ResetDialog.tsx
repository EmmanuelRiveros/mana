import { useMessages } from '../../hooks/useLanguage';
import { Button } from '../layout/Button';
import { Modal } from '../layout/Modal';

interface ResetDialogProps {
  onReset: () => void;
  onClose: () => void;
}

export function ResetDialog({ onReset, onClose }: ResetDialogProps) {
  const t = useMessages();
  return (
    <Modal title={t.reset.title} onClose={onClose}>
      <p>
        {t.reset.detail} <strong>{t.reset.warning}</strong>
      </p>
      <p>{t.reset.kept}</p>
      <Button onClick={onClose}>{t.reset.cancel}</Button>
      <Button tone="danger" onClick={onReset}>
        {t.reset.confirm}
      </Button>
    </Modal>
  );
}
