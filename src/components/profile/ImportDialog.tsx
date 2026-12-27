import { useLanguage, useMessages } from '../../hooks/useLanguage';
import type { ImportResult, SavedProgress } from '../../lib/progressFile';
import { Button } from '../layout/Button';
import { Modal } from '../layout/Modal';

interface ImportDialogProps {
  result: ImportResult;
  onImport: (progress: SavedProgress) => void;
  onClose: () => void;
}

/** Pide confirmación antes de reemplazar el progreso o explica por qué no se puede usar el archivo. */
export function ImportDialog({ result, onImport, onClose }: ImportDialogProps) {
  const t = useMessages();
  const language = useLanguage();
  if (!result.ok)
    return (
      <Modal title={t.transfer.errorTitle} onClose={onClose}>
        <p>{t.transfer.errors[result.error]}</p>
        <p>{t.transfer.untouched}</p>
        <Button onClick={onClose}>{t.transfer.dismiss}</Button>
      </Modal>
    );

  const { progress, exportedAt } = result;
  return (
    <Modal title={t.transfer.confirmTitle} onClose={onClose}>
      <div className="rounded-2xl border-2 border-stone-200 bg-white px-4 py-3">
        <p className="font-bold">{t.transfer.summary(progress.completedLessonIds.length, progress.xp)}</p>
        {exportedAt && (
          <p className="text-sm text-stone-600">
            {t.transfer.savedOn(exportedAt.toLocaleDateString(language, { dateStyle: 'long' }))}
          </p>
        )}
      </div>
      <p>
        {t.transfer.detail} <strong>{t.transfer.warning}</strong>
      </p>
      <p>{t.transfer.kept}</p>
      <Button onClick={onClose}>{t.transfer.cancel}</Button>
      <Button tone="danger" onClick={() => onImport(progress)}>
        {t.transfer.confirm}
      </Button>
    </Modal>
  );
}
