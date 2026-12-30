import { Download, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { downloadJson } from '../../lib/download';
import {
  getExportFileName,
  MAX_FILE_BYTES,
  parseProgressFile,
  serializeProgress,
  type ImportResult,
} from '../../lib/progressFile';
import { useProgressStore } from '../../store/useProgressStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { ImportDialog } from './ImportDialog';
import { SettingsButton } from './SettingsButton';

async function readProgressFile(file: File): Promise<ImportResult> {
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: 'not_mana' };
  try {
    return parseProgressFile(await file.text(), new Date());
  } catch {
    // El archivo se borró o el dispositivo no deja leerlo.
    return { ok: false, error: 'damaged' };
  }
}

/** Guarda el progreso en un archivo y lo recupera de uno. Los ajustes del dispositivo no entran en la copia. */
export function ProgressTransfer() {
  const t = useMessages();
  const importProgress = useProgressStore((state) => state.importProgress);
  const setRoute = useSettingsStore((state) => state.setRoute);
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [done, setDone] = useState<'exported' | 'imported' | null>(null);

  function exportProgress() {
    const now = new Date();
    downloadJson(getExportFileName(now), serializeProgress(useProgressStore.getState(), now));
    setDone('exported');
  }

  return (
    <>
      <SettingsButton icon={Download} label={t.settings.exportProgress} onClick={exportProgress} />
      <SettingsButton
        icon={Upload}
        label={t.settings.importProgress}
        onClick={() => {
          setDone(null);
          input.current?.click();
        }}
      />
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (event) => {
          const { currentTarget } = event;
          const file = currentTarget.files?.[0];
          if (file) setResult(await readProgressFile(file));
          // Para poder elegir otra vez el mismo archivo.
          currentTarget.value = '';
        }}
      />
      <p
        role="status"
        className="rounded-xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-950 empty:sr-only"
      >
        {done && t.transfer[done]}
      </p>
      {result && (
        <ImportDialog
          result={result}
          onImport={(progress) => {
            importProgress(progress);
            // Aprender se abre en el libro de la última lección de la copia, no en el que se miraba aquí.
            setRoute(null);
            setResult(null);
            setDone('imported');
          }}
          onClose={() => setResult(null)}
        />
      )}
    </>
  );
}
