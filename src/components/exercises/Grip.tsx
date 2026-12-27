import { GripVertical } from 'lucide-react';

/** Asa de una tarjeta que se puede arrastrar. Desde aquí un dedo la arrastra siempre, aunque la pantalla se desplace. */
export function Grip() {
  return (
    <span
      data-grip
      aria-hidden
      className="-my-3 -mr-3 ml-auto grid w-11 shrink-0 cursor-grab touch-none place-items-center self-stretch text-stone-500"
    >
      <GripVertical className="size-5" />
    </span>
  );
}
