import { describe, expect, it } from 'vitest'
import { createTestI18n } from '@/i18n'
import { SUPPORTED_LOCALES } from '@/i18n/locale'

/**
 * Real-call contract: every key actually invoked by UI source files (views,
 * hooks, services) must resolve in all seven locales to a non-empty localized
 * string, and placeholders must interpolate.
 *
 * Extracted from source, not asserted from an arbitrary list:
 *  - 5 OAuth keys consumed by AuthorizeView.vue
 *  - 18 flat webApp.* keys consumed by IndexView.vue / use-web-app.ts
 *  - 5 forbidden keys consumed by ForbiddenView.vue
 *  - 5 notFound keys consumed by NotFoundView.vue
 *  - 4 runtime keys consumed by MessageTraceModal.vue / LoginForm.vue /
 *    PreviewDebugChat.vue / FeedbackModal.vue
 *  = 37 unique keys × 7 locales
 */
describe('i18n real-call contract (source-extracted keys)', () => {
  const OAUTH_KEYS = [
    'auth.oauth.authorizeFailed',
    'auth.oauth.authorizeLoginFailed',
    'auth.oauth.backToLogin',
    'auth.oauth.loggingIn',
    'auth.oauth.noCode',
  ] as const

  // Flat webApp.* keys actually called in IndexView.vue and use-web-app.ts
  const WEBAPP_KEYS = [
    'webApp.aiDisclaimer',
    'webApp.botFallback',
    'webApp.conversationList',
    'webApp.delete',
    'webApp.emptyList',
    'webApp.emptyPinned',
    'webApp.emptyQuery',
    'webApp.imageUnsupported',
    'webApp.newConversation',
    'webApp.pendingQuery',
    'webApp.pin',
    'webApp.pinnedConversations',
    'webApp.recordingFailed',
    'webApp.recordingStarted',
    'webApp.rename',
    'webApp.sendPlaceholder',
    'webApp.stopResponse',
    'webApp.unpin',
  ] as const

  const FORBIDDEN_KEYS = [
    'auth.errors.forbidden.aiAgentHome',
    'auth.errors.forbidden.description',
    'auth.errors.forbidden.goHome',
    'auth.errors.forbidden.heading',
    'auth.errors.forbidden.title',
  ] as const

  const NOT_FOUND_KEYS = [
    'auth.errors.notFound.aiAgentHome',
    'auth.errors.notFound.description',
    'auth.errors.notFound.goHome',
    'auth.errors.notFound.heading',
    'auth.errors.notFound.title',
  ] as const

  const CONTRACT_KEYS = [...OAUTH_KEYS, ...WEBAPP_KEYS, ...FORBIDDEN_KEYS, ...NOT_FOUND_KEYS] as const

  // Keys invoked by components/views that were missing from every locale
  const RUNTIME_KEYS = [
    'authForm.resetPassword',
    'chat.messageTrace.loadFailed',
    'appStudio.debug.stopResponse',
    'common.actions.submit',
  ] as const

  it('every source-extracted contract key resolves to a localized string in all locales', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const i18n = createTestI18n(locale)
      for (const key of [...CONTRACT_KEYS, ...RUNTIME_KEYS]) {
        expect(i18n.global.te(key), `${locale}:${key} should exist`).toBe(true)
        const value = i18n.global.t(key)
        expect(value).not.toBe(key)
        expect(value).not.toBe(key.split('.').pop())
        expect(value.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('webApp.sendPlaceholder interpolates {name} and forbidden/notFound heading/title are non-empty', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const i18n = createTestI18n(locale)
      const value = i18n.global.t('webApp.sendPlaceholder', { name: 'TestApp' })
      expect(value).toContain('TestApp')
      for (const key of [...FORBIDDEN_KEYS, ...NOT_FOUND_KEYS]) {
        const v = i18n.global.t(key)
        expect(v.length).toBeGreaterThan(0)
      }
    }
  })
})
