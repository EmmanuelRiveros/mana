import { Languages } from 'lucide-react';
import { useLanguage, useMessages } from '../../hooks/useLanguage';
import { LANGUAGE_NAMES, LANGUAGES } from '../../i18n';
import { useSettingsStore } from '../../store/useSettingsStore';
import { SettingChoice } from '../layout/SettingChoice';

/** Cambia el idioma de toda la app al momento. El progreso es el mismo en todos. */
export function LanguagePicker() {
  const setLanguage = useSettingsStore((settings) => settings.setLanguage);
  const language = useLanguage();
  const t = useMessages();
  return (
    <SettingChoice
      icon={Languages}
      label={t.settings.language}
      name="language"
      options={LANGUAGES.map((id) => ({ value: id, label: LANGUAGE_NAMES[id], lang: id }))}
      value={language}
      onChange={setLanguage}
    />
  );
}
