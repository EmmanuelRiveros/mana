import { X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useMessages } from '../../hooks/useLanguage';

interface ModalProps {
  title: ReactNode;
  /** Una línea pequeña bajo el título. */
  subtitle?: string;
  /** Botones de la cabecera, antes del de cerrar. */
  actions?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

/** Panel que sube desde abajo. Usa <dialog>, que ya resuelve el foco y la tecla Escape. */
export function Modal({ title, subtitle, actions, onClose, children }: ModalProps) {
  const t = useMessages();
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  /** Dónde empezó el toque. Seleccionar texto y soltar fuera del panel no debe cerrarlo. */
  const pressed = useRef<EventTarget>(null);

  // useLayoutEffect y no useEffect: hay que cerrarlo antes de que salga de la página para que el foco vuelva a su sitio.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    closeRef.current?.focus({ preventScroll: true });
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
      // El navegador puede cerrarlo sin preguntar si se pulsa Escape varias veces seguidas.
      onClose={({ target, currentTarget }) => target === currentTarget && !currentTarget.open && onClose()}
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
          <div className="mr-auto min-w-0">
            <h2 id={titleId} className="text-xl font-bold">
              {title}
            </h2>
            {subtitle && <p className="text-sm leading-tight text-stone-600">{subtitle}</p>}
          </div>
          {actions}
          <button
            ref={closeRef}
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
