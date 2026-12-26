import { Modal } from '../layout/Modal';

interface StudyPreviewProps {
  title: string;
  description: string;
  reference: string;
  exerciseCount: number;
  xp: number;
  onSimulate: () => void;
  onClose: () => void;
}

/** Provisional: en la Fase 3 lo sustituye LessonRunner. El botón de simular solo existe en `npm run dev`. */
export function StudyPreview(props: StudyPreviewProps) {
  return (
    <Modal title={props.title} onClose={props.onClose}>
      <p>{props.description}</p>
      <p className="text-stone-600">
        {props.reference} (VBL) · {props.exerciseCount} ejercicios · {props.xp} XP
      </p>
      <p className="rounded-xl bg-stone-100 p-3">Los ejercicios estarán disponibles pronto.</p>
      {import.meta.env.DEV && (
        <button
          type="button"
          onClick={props.onSimulate}
          className="w-full rounded-2xl border-b-4 border-emerald-900 bg-emerald-700 py-3 font-bold text-white active:translate-y-1 active:border-b-0"
        >
          Simular que la completé (solo pruebas)
        </button>
      )}
    </Modal>
  );
}
