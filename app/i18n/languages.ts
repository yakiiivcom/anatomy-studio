/**
 * Registry of valid ISO 639-1 two-letter language codes.
 * Only CSV files in `i18n/` whose filename matches `<lang>_<REGION>.csv`
 * AND whose `<lang>` code exists in this registry are exposed in the language selector.
 */
export interface LanguageMeta {
  /** ISO 639-1 two-letter code shown in the UI selector (e.g. "en", "ru", "es"). */
  code: string;
  /** Native endonym for accessibility labels / tooltips. */
  nativeName: string;
  /** Default BCP-47 locale tag for number formatting. */
  locale: string;
}

export const VALID_LANGUAGES: Readonly<Record<string, LanguageMeta>> = {
  af: { code: 'af', nativeName: 'Afrikaans', locale: 'af-ZA' },
  ar: { code: 'ar', nativeName: 'العربية', locale: 'ar-SA' },
  az: { code: 'az', nativeName: 'Azərbaycan', locale: 'az-AZ' },
  be: { code: 'be', nativeName: 'Беларуская', locale: 'be-BY' },
  bg: { code: 'bg', nativeName: 'Български', locale: 'bg-BG' },
  bn: { code: 'bn', nativeName: 'বাংলা', locale: 'bn-BD' },
  bs: { code: 'bs', nativeName: 'Bosanski', locale: 'bs-BA' },
  ca: { code: 'ca', nativeName: 'Català', locale: 'ca-ES' },
  cs: { code: 'cs', nativeName: 'Čeština', locale: 'cs-CZ' },
  da: { code: 'da', nativeName: 'Dansk', locale: 'da-DK' },
  de: { code: 'de', nativeName: 'Deutsch', locale: 'de-DE' },
  el: { code: 'el', nativeName: 'Ελληνικά', locale: 'el-GR' },
  en: { code: 'en', nativeName: 'English', locale: 'en-US' },
  es: { code: 'es', nativeName: 'Español', locale: 'es-ES' },
  et: { code: 'et', nativeName: 'Eesti', locale: 'et-EE' },
  eu: { code: 'eu', nativeName: 'Euskara', locale: 'eu-ES' },
  fa: { code: 'fa', nativeName: 'فارسی', locale: 'fa-IR' },
  fi: { code: 'fi', nativeName: 'Suomi', locale: 'fi-FI' },
  fr: { code: 'fr', nativeName: 'Français', locale: 'fr-FR' },
  ga: { code: 'ga', nativeName: 'Gaeilge', locale: 'ga-IE' },
  gl: { code: 'gl', nativeName: 'Galego', locale: 'gl-ES' },
  he: { code: 'he', nativeName: 'עברית', locale: 'he-IL' },
  hi: { code: 'hi', nativeName: 'हिन्दी', locale: 'hi-IN' },
  hr: { code: 'hr', nativeName: 'Hrvatski', locale: 'hr-HR' },
  hu: { code: 'hu', nativeName: 'Magyar', locale: 'hu-HU' },
  hy: { code: 'hy', nativeName: 'Հայերեն', locale: 'hy-AM' },
  id: { code: 'id', nativeName: 'Bahasa Indonesia', locale: 'id-ID' },
  is: { code: 'is', nativeName: 'Íslenska', locale: 'is-IS' },
  it: { code: 'it', nativeName: 'Italiano', locale: 'it-IT' },
  ja: { code: 'ja', nativeName: '日本語', locale: 'ja-JP' },
  ka: { code: 'ka', nativeName: 'ქართული', locale: 'ka-GE' },
  kk: { code: 'kk', nativeName: 'Қазақша', locale: 'kk-KZ' },
  km: { code: 'km', nativeName: 'ភាសាខ្មែរ', locale: 'km-KH' },
  ko: { code: 'ko', nativeName: '한국어', locale: 'ko-KR' },
  lo: { code: 'lo', nativeName: 'ລາວ', locale: 'lo-LA' },
  lt: { code: 'lt', nativeName: 'Lietuvių', locale: 'lt-LT' },
  lv: { code: 'lv', nativeName: 'Latviešu', locale: 'lv-LV' },
  mk: { code: 'mk', nativeName: 'Македонски', locale: 'mk-MK' },
  mn: { code: 'mn', nativeName: 'Монгол', locale: 'mn-MN' },
  ms: { code: 'ms', nativeName: 'Bahasa Melayu', locale: 'ms-MY' },
  mt: { code: 'mt', nativeName: 'Malti', locale: 'mt-MT' },
  my: { code: 'my', nativeName: 'မြန်မာ', locale: 'my-MM' },
  ne: { code: 'ne', nativeName: 'नेपाली', locale: 'ne-NP' },
  nl: { code: 'nl', nativeName: 'Nederlands', locale: 'nl-NL' },
  no: { code: 'no', nativeName: 'Norsk', locale: 'nb-NO' },
  pl: { code: 'pl', nativeName: 'Polski', locale: 'pl-PL' },
  pt: { code: 'pt', nativeName: 'Português', locale: 'pt-PT' },
  ro: { code: 'ro', nativeName: 'Română', locale: 'ro-RO' },
  ru: { code: 'ru', nativeName: 'Русский', locale: 'ru-RU' },
  si: { code: 'si', nativeName: 'සිංහල', locale: 'si-LK' },
  sk: { code: 'sk', nativeName: 'Slovenčina', locale: 'sk-SK' },
  sl: { code: 'sl', nativeName: 'Slovenščina', locale: 'sl-SI' },
  sq: { code: 'sq', nativeName: 'Shqip', locale: 'sq-AL' },
  sr: { code: 'sr', nativeName: 'Српски', locale: 'sr-RS' },
  sv: { code: 'sv', nativeName: 'Svenska', locale: 'sv-SE' },
  sw: { code: 'sw', nativeName: 'Kiswahili', locale: 'sw-KE' },
  ta: { code: 'ta', nativeName: 'தமிழ்', locale: 'ta-IN' },
  te: { code: 'te', nativeName: 'తెలుగు', locale: 'te-IN' },
  th: { code: 'th', nativeName: 'ไทย', locale: 'th-TH' },
  tl: { code: 'tl', nativeName: 'Tagalog', locale: 'tl-PH' },
  tr: { code: 'tr', nativeName: 'Türkçe', locale: 'tr-TR' },
  uk: { code: 'uk', nativeName: 'Українська', locale: 'uk-UA' },
  ur: { code: 'ur', nativeName: 'اردو', locale: 'ur-PK' },
  uz: { code: 'uz', nativeName: 'Oʻzbekcha', locale: 'uz-UZ' },
  vi: { code: 'vi', nativeName: 'Tiếng Việt', locale: 'vi-VN' },
  zh: { code: 'zh', nativeName: '中文', locale: 'zh-CN' },
};

export function isValidLanguageCode(code: string): boolean {
  return Object.prototype.hasOwnProperty.call(VALID_LANGUAGES, code);
}
