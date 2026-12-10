import { describe, expect, it } from 'vitest'
import { createTestI18n } from '@/i18n'
import { SUPPORTED_LOCALES, type AppLocale } from '@/i18n/locale'

/**
 * OAuth authorization contract: keys consumed by AuthorizeView.vue must
 * resolve in every locale without falling back to the raw key.
 */
describe('i18n OAuth authorization contract', () => {
  const OAUTH_KEYS = [
    'auth.oauth.authorizeFailed',
    'auth.oauth.authorizeLoginFailed',
    'auth.oauth.backToLogin',
    'auth.oauth.loggingIn',
    'auth.oauth.noCode',
  ] as const

  it('renders every OAuth key in all locales without falling back to the raw key', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const i18n = createTestI18n(locale)
      for (const key of OAUTH_KEYS) {
        expect(i18n.global.te(key), `${locale}:${key} should exist`).toBe(true)
        const value = i18n.global.t(key)
        expect(value).not.toBe(key)
        expect(value.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('webApp keys exist in all locales', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const i18n = createTestI18n(locale)
      const webAppKeys = [
        'webApp.stopResponse',
        'webApp.sendPlaceholder',
        'webApp.botFallback',
        'webApp.aiDisclaimer',
      ] as const
      for (const key of webAppKeys) {
        expect(i18n.global.te(key), `${locale}:${key} should exist`).toBe(true)
        const value = i18n.global.t(key)
        expect(value).not.toBe(key)
        expect(value.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('webApp.sendPlaceholder resolves with name interpolation', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const i18n = createTestI18n(locale)
      const value = i18n.global.t('webApp.sendPlaceholder', { name: 'TestApp' })
      expect(value).toContain('TestApp')
    }
  })
})
