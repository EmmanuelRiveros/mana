import { ChevronRight, type LucideIcon } from 'lucide-react';

interface SettingsButtonProps {
  icon: LucideIcon;
  label: string;
  tone?: string;
  onClick: () => void;
}

export function SettingsButton({ icon: Icon, label, tone = '', onClick }: SettingsButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-14 w-full items-center gap-3 border-2 border-b-4 border-stone-300 bg-white px-4 py-2 font-bold active:mb-0.5 active:translate-y-0.5 active:border-b-2 ${tone}`}
    >
      <Icon aria-hidden className="size-6 opacity-70" />
      <span className="flex-1 text-left">{label}</span>
      <ChevronRight aria-hidden className="size-5 text-stone-500" />
    </button>
  );
}
