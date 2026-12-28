import { Compass, Info, MessageCircleHeart, RotateCcw } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { SoundSwitch } from '../about/SoundSwitch';
import { AutoReadSwitch } from './AutoReadSwitch';
import { LanguagePicker } from './LanguagePicker';
import { ProgressTransfer } from './ProgressTransfer';
import { SettingsButton } from './SettingsButton';
import { SpeechRatePicker } from './SpeechRatePicker';

interface SettingsSectionProps {
  onReport: () => void;
  onOpenGuide: () => void;
  onOpenAbout: () => void;
  onReset: () => void;
}

export function SettingsSection({ onReport, onOpenGuide, onOpenAbout, onReset }: SettingsSectionProps) {
  const t = useMessages();
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-bold">{t.settings.title}</h3>
      <LanguagePicker />
      <SoundSwitch />
      <AutoReadSwitch />
      <SpeechRatePicker />
      <ProgressTransfer />
      <SettingsButton
        icon={MessageCircleHeart}
        label={t.report.open}
        tone="text-amber-900"
        onClick={onReport}
      />
      <SettingsButton icon={Compass} label={t.settings.guide} onClick={onOpenGuide} />
      <SettingsButton icon={Info} label={t.settings.about} onClick={onOpenAbout} />
      <SettingsButton icon={RotateCcw} label={t.settings.reset} tone="text-rose-800" onClick={onReset} />
    </section>
  );
}
