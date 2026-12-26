import { AudioLines } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { useSettingsStore } from '../../store/useSettingsStore';
import { SettingSwitch } from '../layout/SettingSwitch';

export function AutoReadSwitch() {
  const { autoRead, toggleAutoRead } = useSettingsStore();
  const t = useMessages();
  return (
    <SettingSwitch
      icon={AudioLines}
      label={t.settings.autoRead}
      checked={autoRead}
      onToggle={toggleAutoRead}
    />
  );
}
