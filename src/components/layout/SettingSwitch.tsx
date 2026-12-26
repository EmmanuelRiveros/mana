import type { LucideIcon } from 'lucide-react';

interface SettingSwitchProps {
  icon: LucideIcon;
  label: string;
  checked: boolean;
  onToggle: () => void;
}

/** Ajuste que se enciende y se apaga. */
export function SettingSwitch({ icon: Icon, label, checked, onToggle }: SettingSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="flex min-h-14 w-full items-center gap-3 border-2 border-b-4 border-stone-300 bg-white px-4 py-2 font-bold active:mb-0.5 active:translate-y-0.5 active:border-b-2"
    >
      <Icon aria-hidden className="size-6 text-stone-600" />
      <span className="flex-1 text-left">{label}</span>
      <span
        aria-hidden
        className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${checked ? 'bg-emerald-700' : 'bg-stone-300'}`}
      >
        <span
          className={`size-5 rounded-full bg-white transition-transform duration-150 motion-reduce:transition-none ${checked ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  );
}
