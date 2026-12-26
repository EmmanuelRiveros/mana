import { ChevronRight, Info, RotateCcw, type LucideIcon } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { SoundSwitch } from '../about/SoundSwitch';
import { AutoReadSwitch } from './AutoReadSwitch';
import { LanguagePicker } from './LanguagePicker';

interface SettingsSectionProps {
  onOpenAbout: () => void;
  onReset: () => void;
}

export function SettingsSection({ onOpenAbout, onReset }: SettingsSectionProps) {
  const t = useMessages();
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-bold">{t.settings.title}</h3>
      <LanguagePicker />
      <SoundSwitch />
      <AutoReadSwitch />
      <SettingsButton icon={Info} label={t.settings.about} onClick={onOpenAbout} />
      <SettingsButton icon={RotateCcw} label={t.settings.reset} tone="text-rose-800" onClick={onReset} />
    </section>
  );
}

interface SettingsButtonProps {
  icon: LucideIcon;
  label: string;
  tone?: string;
  onClick: () => void;
}

function SettingsButton({ icon: Icon, label, tone = '', onClick }: SettingsButtonProps) {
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
