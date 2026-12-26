import { Volume2, VolumeX } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { playSound } from '../../lib/sounds';
import { useSettingsStore } from '../../store/useSettingsStore';
import { SettingSwitch } from '../layout/SettingSwitch';

export function SoundSwitch() {
  const { soundOn, toggleSound } = useSettingsStore();
  const t = useMessages();
  return (
    <SettingSwitch
      icon={soundOn ? Volume2 : VolumeX}
      label={t.settings.sounds}
      checked={soundOn}
      onToggle={() => {
        if (!soundOn) playSound('correct');
        toggleSound();
      }}
    />
  );
}
