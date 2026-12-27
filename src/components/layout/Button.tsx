import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';

const TONES = {
  success: 'border-emerald-900 bg-emerald-700 text-white',
  danger: 'border-rose-900 bg-rose-700 text-white',
  neutral: 'border-stone-300 bg-white text-stone-800',
};

type Tone = keyof typeof TONES;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
}

/**
 * Botón principal con efecto 3D: al pulsarlo baja y su borde se reduce. Con `aria-disabled` se ve igual que con
 * `disabled`, pero conserva el foco; quien lo usa debe ignorar el clic.
 */
export function Button({ tone = 'success', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`w-full border-b-4 px-4 py-3 text-lg font-bold not-aria-disabled:enabled:active:mb-0.5 not-aria-disabled:enabled:active:translate-y-0.5 not-aria-disabled:enabled:active:border-b-2 disabled:border-stone-300 disabled:bg-stone-200 disabled:text-stone-500 aria-disabled:border-stone-300 aria-disabled:bg-stone-200 aria-disabled:text-stone-500 ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}

interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  tone?: Tone;
}

/** Un enlace que se ve y se pulsa como `Button`. */
export function ButtonLink({ tone = 'success', className = '', ...props }: ButtonLinkProps) {
  return (
    <a
      className={`block w-full border-b-4 px-4 py-3 text-center text-lg font-bold active:mb-0.5 active:translate-y-0.5 active:border-b-2 ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}
