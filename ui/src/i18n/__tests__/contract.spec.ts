import { describe, expect, it } from 'vitest'
import { createTestI18n } from '@/i18n'
import { SUPPORTED_LOCALES } from '@/i18n/locale'
import zhCN from '@/i18n/messages/zh-CN'

/**
 * Business-semantic contract: keys actually rendered by UI pages must resolve
 * in every locale without the fallback returning the raw key.
 */
describe('i18n business-semantic contract', () => {
  const WEBAPP_KEYS = [
    'webApp.loadAppFailed',
    'webApp.sendFailed',
    'webApp.stopFailed',
    'webApp.loadConversationListFailed',
    'webApp.sendPlaceholder',
    'webApp.botFallback',
    'webApp.aiDisclaimer',
    'webApp.emptyQuery',
    'webApp.pendingQuery',
    'webApp.imageUnsupported',
    'webApp.recordingStarted',
    'webApp.recordingFailed',
    'webApp.newConversation',
    'webApp.pin',
    'webApp.unpin',
    'webApp.rename',
    'webApp.delete',
    'webApp.pinnedConversations',
    'webApp.emptyPinned',
    'webApp.conversationList',
    'webApp.emptyList',
  ] as const

  const OAUTH_KEYS = [
    'auth.oauth.authorizeFailed',
    'auth.oauth.authorizeLoginFailed',
    'auth.oauth.backToLogin',
    'auth.oauth.loggingIn',
    'auth.oauth.noCode',
  ] as const

  const ACCESS_DENIED_KEYS = [
    'auth.errors.forbidden.title',
    'auth.errors.forbidden.aiAgentHome',
    'auth.errors.forbidden.description',
    'auth.errors.forbidden.goHome',
    'auth.errors.forbidden.heading',
  ] as const

  const NOT_FOUND_KEYS = [
    'auth.errors.notFound.title',
    'auth.errors.notFound.aiAgentHome',
    'auth.errors.notFound.description',
    'auth.errors.notFound.goHome',
    'auth.errors.notFound.heading',
  ] as const

  const CONTRACT_KEYS = [...WEBAPP_KEYS, ...OAUTH_KEYS, ...ACCESS_DENIED_KEYS, ...NOT_FOUND_KEYS] as const

  it('renders every contract key in all locales without falling back to the raw key', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const i18n = createTestI18n(locale)
      for (const key of CONTRACT_KEYS) {
        expect(i18n.global.te(key), `${locale}:${key} should exist`).toBe(true)
        const value = i18n.global.t(key)
        expect(value).not.toBe(key)
        expect(value.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('auth.errors.notFound.* values are non-empty strings in all locales', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const i18n = createTestI18n(locale)
      for (const key of NOT_FOUND_KEYS) {
        const value = i18n.global.t(key)
        expect(value.length).toBeGreaterThan(0)
      }
    }
  })

  it('auth.errors.forbidden.* values are non-empty strings in all locales', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const i18n = createTestI18n(locale)
      for (const key of ACCESS_DENIED_KEYS) {
        const value = i18n.global.t(key)
        expect(value.length).toBeGreaterThan(0)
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

  it('auth.oauth.* values exist in all locales', () => {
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

  it('contract keys match zh-CN source exactly', () => {
    for (const key of CONTRACT_KEYS) {
      expect(zhCN).toHaveProperty(key.split('.'))
    }
  })
})
