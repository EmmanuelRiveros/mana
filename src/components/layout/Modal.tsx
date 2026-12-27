import { X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useMessages } from '../../hooks/useLanguage';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Panel que sube desde abajo. Usa <dialog>, que ya resuelve el foco y la tecla Escape. */
export function Modal({ title, onClose, children }: ModalProps) {
  const t = useMessages();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  /** Dónde empezó el toque. Seleccionar texto y soltar fuera del panel no debe cerrarlo. */
  const pressed = useRef<EventTarget>(null);

  // useLayoutEffect y no useEffect: hay que cerrarlo antes de que salga de la página para que el foco vuelva a su sitio.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        pressed.current = event.target;
      }}
      onClick={(event) => {
        const { target, currentTarget } = event;
        if (target === currentTarget && pressed.current === currentTarget) onClose();
      }}
      className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-md scroll-pt-18 overflow-y-auto rounded-t-3xl bg-cream text-stone-800 backdrop:bg-stone-900/50"
    >
      <div className="px-5 pb-safe-8">
        {/* Fija: el título y el botón de cerrar siguen a la vista en un panel largo. */}
        <div className="sticky top-0 z-10 -mx-5 flex items-center justify-between gap-3 bg-cream pt-4 pr-3 pb-1 pl-5">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="grid size-11 shrink-0 place-items-center text-stone-500 hover:bg-stone-100"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <div className="mt-1 space-y-4">{children}</div>
      </div>
    </dialog>
  );
}
