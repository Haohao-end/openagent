import { beforeEach, describe, expect, it } from 'vitest'

import {
  APP_LOCALE_STORAGE_KEY,
  DEFAULT_LOCALE,
  getAppLocale,
  setAppLocale,
  SUPPORTED_LOCALES,
  createTestI18n,
} from '@/i18n'
import { isSupportedLocale, resolveStoredLocale, syncDocumentLanguage, LOCALE_NAMES } from '@/i18n/locale'

describe('i18n locale management', () => {
  beforeEach(() => {
    localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
  })

  it('defaults to zh-CN when localStorage is empty', () => {
    localStorage.clear()

    expect(resolveStoredLocale()).toBe(DEFAULT_LOCALE)
  })

  it('persists locale changes and updates the active locale immediately', () => {
    setAppLocale('en-US')

    expect(localStorage.getItem(APP_LOCALE_STORAGE_KEY)).toBe('en-US')
    expect(getAppLocale()).toBe('en-US')
    expect(document.documentElement.lang).toBe('en-US')
  })

  it('falls back to zh-CN when the stored locale is unsupported', () => {
    localStorage.setItem(APP_LOCALE_STORAGE_KEY, 'fr-FR')

    expect(resolveStoredLocale()).toBe(DEFAULT_LOCALE)
  })

  it('supports exactly the seven configured application locales', () => {
    expect(SUPPORTED_LOCALES).toEqual(['zh-CN', 'en-US', 'zh-TW', 'pt-BR', 'ja-JP', 'de-DE', 'ko-KR'])
  })

  it.each(SUPPORTED_LOCALES)('persists, restores and renders %s', (locale) => {
    expect(isSupportedLocale(locale)).toBe(true)
    setAppLocale(locale)
    expect(localStorage.getItem(APP_LOCALE_STORAGE_KEY)).toBe(locale)
    expect(resolveStoredLocale()).toBe(locale)
    expect(getAppLocale()).toBe(locale)
    expect(document.documentElement.lang).toBe(locale)
    const instance = createTestI18n(resolveStoredLocale())
    expect(instance.global.te('settings.language.title', locale)).toBe(true)
    expect(instance.global.t('settings.language.title')).not.toBe('settings.language.title')
  })

  it('recognises zh-TW as a supported locale', () => {
    expect(isSupportedLocale('zh-TW')).toBe(true)
    expect(isSupportedLocale('pt-BR')).toBe(true)
    expect(isSupportedLocale('fr-FR')).toBe(false)
  })

  it('resolves zh-TW from localStorage and applies it', () => {
    localStorage.setItem(APP_LOCALE_STORAGE_KEY, 'zh-TW')
    expect(resolveStoredLocale()).toBe('zh-TW')

    setAppLocale('zh-TW')
    expect(getAppLocale()).toBe('zh-TW')
    expect(document.documentElement.lang).toBe('zh-TW')
  })

  it('restores zh-TW after page reload simulation', () => {
    localStorage.setItem(APP_LOCALE_STORAGE_KEY, 'zh-TW')
    expect(resolveStoredLocale()).toBe('zh-TW')
  })

  it('LOCALE_NAMES contains entries for all supported locales', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(LOCALE_NAMES[locale]).toBeDefined()
      expect(LOCALE_NAMES[locale].length).toBeGreaterThan(0)
    }
  })

  it('resolves a translation for zh-TW without using fallback', () => {
    const twI18n = createTestI18n('zh-TW')
    expect(twI18n.global.t('common.actions.cancel')).toBe('取消')
    expect(twI18n.global.t('common.actions.save')).toBe('儲存')
    expect(twI18n.global.t('common.actions.create')).toBe('建立')
    expect(twI18n.global.t('settings.language.title')).toBe('語言設定')
  })

  it('syncDocumentLanguage sets document.documentElement.lang', () => {
    syncDocumentLanguage('zh-TW')
    expect(document.documentElement.lang).toBe('zh-TW')

    syncDocumentLanguage('en-US')
    expect(document.documentElement.lang).toBe('en-US')
  })
})
