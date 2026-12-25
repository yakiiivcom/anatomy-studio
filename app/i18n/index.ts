import { useSyncExternalStore } from 'react';
import { parseTranslationCsv } from './csv.ts';
import { isValidLanguageCode, VALID_LANGUAGES, type LanguageMeta } from './languages.ts';

export type Language = string;

const STORAGE_KEY = 'anatomy-studio:lang';
const CSV_FILENAME_RE = /\/([a-z]{2})_([A-Z]{2})\.csv$/;

type CsvLoader = () => Promise<string>;

// Auto-discover all `i18n/<lang>_<REGION>.csv` files at build/dev time via Vite.
// Adding a new language requires ONLY adding e.g. `i18n/es_ES.csv` — no TS edits needed.
let rawLoaders: Record<string, CsvLoader> = {};
try {
  rawLoaders = import.meta.glob<string>('../../i18n/*.csv', { query: '?raw', import: 'default' });
} catch {
  // Node validation scripts run without Vite's import.meta.glob transform.
}

const loadersByLang = new Map<string, { loader: CsvLoader; locale: string }>();

for (const [path, loader] of Object.entries(rawLoaders)) {
  const match = CSV_FILENAME_RE.exec(path);
  if (!match) continue;
  const [, code, region] = match;
  if (code === 'en' || !isValidLanguageCode(code)) continue;
  if (!loadersByLang.has(code)) {
    loadersByLang.set(code, { loader, locale: `${code}-${region}` });
  }
}

/**
 * Only `en` plus valid ISO 639-1 languages that actually have a `.csv` file in `i18n/`.
 * Invented codes and languages without CSV files are never exposed.
 */
const AVAILABLE_LANGUAGES: readonly LanguageMeta[] = [
  VALID_LANGUAGES.en,
  ...[...loadersByLang.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, entry]) => ({
      ...VALID_LANGUAGES[code],
      locale: entry.locale,
    })),
];

export function getAvailableLanguages(): readonly LanguageMeta[] {
  return AVAILABLE_LANGUAGES;
}

export function isAvailableLanguage(code: string | null | undefined): code is string {
  if (!code) return false;
  return code === 'en' || loadersByLang.has(code);
}

const loadedDictionaries = new Map<string, Map<string, string>>();
const pendingLoads = new Map<string, Promise<void>>();

let currentLanguage = 'en';
let revision = 0;
const listeners = new Set<() => void>();

function notify() {
  revision++;
  for (const listener of listeners) listener();
}

function syncDocument(lang: string) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
}

async function ensureDictionaryLoaded(lang: string): Promise<void> {
  if (lang === 'en' || loadedDictionaries.has(lang)) return;
  const entry = loadersByLang.get(lang);
  if (!entry) return;
  let pending = pendingLoads.get(lang);
  if (!pending) {
    pending = entry
      .loader()
      .then((raw) => {
        loadedDictionaries.set(lang, parseTranslationCsv(raw));
        pendingLoads.delete(lang);
        if (currentLanguage === lang) notify();
      })
      .catch(() => {
        pendingLoads.delete(lang);
      });
    pendingLoads.set(lang, pending);
  }
  await pending;
}

function detectInitialLanguage(): string {
  if (typeof window === 'undefined') return 'en';
  try {
    const param = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
    if (isAvailableLanguage(param)) return param;
  } catch {
    // Ignore malformed URLs.
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)?.toLowerCase();
    if (isAvailableLanguage(saved)) return saved;
  } catch {
    // Storage may be unavailable.
  }
  return 'en';
}

currentLanguage = detectInitialLanguage();
syncDocument(currentLanguage);
if (currentLanguage !== 'en') {
  void ensureDictionaryLoaded(currentLanguage);
}

export function getLanguage(): string {
  return currentLanguage;
}

export function setLanguage(next: string): void {
  const normalized = next.toLowerCase();
  if (!isAvailableLanguage(normalized) || normalized === currentLanguage) return;
  currentLanguage = normalized;
  syncDocument(normalized);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    }
  } catch {
    // Storage may be unavailable.
  }
  notify();
  if (normalized !== 'en') {
    void ensureDictionaryLoaded(normalized);
  }
}

export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * React hook returning the active 2-letter language code (`"en"`, `"ru"`, ...).
 * Re-renders whenever the language changes OR its CSV dictionary finishes loading.
 */
export function useLanguage(): string {
  useSyncExternalStore(
    subscribeLanguage,
    () => revision,
    () => 0,
  );
  return currentLanguage;
}

/**
 * Returns the active translation dictionary (`Map<English, Translated>`) for the current language,
 * or `undefined` when English is active or the CSV has not loaded yet.
 */
export function getActiveDictionary(lang: string = currentLanguage): ReadonlyMap<string, string> | undefined {
  if (lang === 'en') return undefined;
  return loadedDictionaries.get(lang);
}

/**
 * For Node tests or custom loaders: register a parsed CSV dictionary directly.
 */
export function registerDictionaryForTest(lang: string, rawCsv: string): void {
  loadedDictionaries.set(lang, parseTranslationCsv(rawCsv));
}

export function localeFor(lang: string = currentLanguage): string {
  const found = AVAILABLE_LANGUAGES.find((item) => item.code === lang);
  return found?.locale ?? VALID_LANGUAGES[lang]?.locale ?? 'en-US';
}

/**
 * Magento 2–style translation function.
 * Takes the default English string, looks it up in the active language's CSV dictionary,
 * and interpolates optional `{key}` placeholders.
 */
export function __(
  text: string,
  vars?: Record<string, string | number>,
  lang: string = currentLanguage,
): string {
  const dict = lang === 'en' ? undefined : loadedDictionaries.get(lang);
  let out = dict?.get(text) ?? dict?.get(text.trim()) ?? text;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      out = out.replaceAll(`{${name}}`, String(value));
    }
  }
  return out;
}

/**
 * React hook returning a bound `__` function that automatically re-renders
 * when the language or loaded CSV dictionary changes.
 */
export function useI18n() {
  const lang = useLanguage();
  return (text: string, vars?: Record<string, string | number>) => __(text, vars, lang);
}
