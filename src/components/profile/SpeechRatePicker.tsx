import { Gauge } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { SPEECH_RATES, useSettingsStore } from '../../store/useSettingsStore';
import { SettingChoice } from '../layout/SettingChoice';

export function SpeechRatePicker() {
  const { speechRate, setSpeechRate } = useSettingsStore();
  const t = useMessages();
  return (
    <SettingChoice
      icon={Gauge}
      label={t.settings.speechRate}
      name="speech-rate"
      options={SPEECH_RATES.map((rate) => ({ value: rate, label: `${rate}×` }))}
      value={speechRate}
      onChange={setSpeechRate}
    />
  );
}
