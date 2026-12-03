import storage from '@/utils/storage'

export const SUPPORTED_LOCALES = ['zh-CN', 'en-US', 'zh-TW', 'pt-BR', 'ja-JP', 'de-DE', 'ko-KR'] as const

export type AppLocale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: AppLocale = 'zh-CN'
export const FALLBACK_LOCALE: AppLocale = 'zh-CN'
export const APP_LOCALE_STORAGE_KEY = 'app:locale'

/**
 * Native display names for every supported locale.
 * The language picker shows each name in its own language, so this map is the
 * single source of truth for the selector and avoids duplicate locale lists.
 */
export const LOCALE_NAMES: Record<AppLocale, string> = {
  'zh-CN': '简体中文',
  'en-US': 'English',
  'zh-TW': '繁體中文（台灣）',
  'pt-BR': 'Português (Brasil)',
  'ja-JP': '日本語',
  'de-DE': 'Deutsch',
  'ko-KR': '한국어',
}

const supportedLocaleSet = new Set<string>(SUPPORTED_LOCALES)

export const isSupportedLocale = (value: unknown): value is AppLocale => {
  return typeof value === 'string' && supportedLocaleSet.has(value)
}

export const resolveStoredLocale = (): AppLocale => {
  const storedLocale = storage.get(APP_LOCALE_STORAGE_KEY, DEFAULT_LOCALE)

  if (isSupportedLocale(storedLocale)) {
    return storedLocale
  }

  return DEFAULT_LOCALE
}

export const syncDocumentLanguage = (locale: AppLocale) => {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale
}
