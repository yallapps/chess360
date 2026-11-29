import { useSettings } from '@/state/settingsStore';
import en, { type Messages } from './en';
import fr from './fr';

export type Language = 'en' | 'fr';
export type LanguagePreference = 'system' | Language;
export type { Messages };

const CATALOGS: Record<Language, Messages> = { en, fr };

/** Native name of each language, shown as-is in the language picker. */
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', fr: 'Français' };

/**
 * Device language, read through Intl (available in Hermes and browsers), so no
 * native module is needed. Anything other than French falls back to English.
 */
export function systemLanguage(): Language {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale;
    return locale.toLowerCase().startsWith('fr') ? 'fr' : 'en';
  } catch {
    return 'en';
  }
}

export function resolveLanguage(pref: LanguagePreference): Language {
  return pref === 'system' ? systemLanguage() : pref;
}

/** Current strings, outside React (helpers called during render). */
export function getMessages(): Messages {
  return CATALOGS[resolveLanguage(useSettings.getState().language)];
}

/** Current strings; re-renders the component when the language changes. */
export function useT(): Messages {
  const pref = useSettings((s) => s.language);
  return CATALOGS[resolveLanguage(pref)];
}

/** BCP 47 tag for date formatting. */
export function useLocale(): string {
  return resolveLanguage(useSettings((s) => s.language)) === 'fr' ? 'fr-FR' : 'en-US';
}
