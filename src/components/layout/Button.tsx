import type { ButtonHTMLAttributes } from 'react';

const TONES = {
  success: 'border-emerald-900 bg-emerald-700 text-white',
  warning: 'border-amber-900 bg-amber-700 text-white',
  danger: 'border-rose-900 bg-rose-700 text-white',
  neutral: 'border-stone-300 bg-white text-stone-800',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: keyof typeof TONES;
}

/** Botón principal con efecto 3D: al pulsarlo baja y su borde se reduce. */
export function Button({ tone = 'success', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`w-full border-b-4 px-4 py-3 text-lg font-bold enabled:active:mb-0.5 enabled:active:translate-y-0.5 enabled:active:border-b-2 disabled:border-stone-300 disabled:bg-stone-200 disabled:text-stone-500 ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}
