import { describe, expect, it } from 'vitest'
import { createTestI18n } from '@/i18n'
import { SUPPORTED_LOCALES } from '@/i18n/locale'

type Translate = (key: string, ...options: unknown[]) => string

const makeT = (locale: string): Translate => {
  const i18n = createTestI18n(locale as Parameters<typeof createTestI18n>[0])
  return i18n.global.t.bind(i18n.global)
}

describe('i18n contract key coverage', () => {
  const oauthKeys = [
    'auth.oauth.authorizeFailed',
    'auth.oauth.noCode',
    'auth.oauth.authorizeLoginFailed',
    'auth.oauth.loggingIn',
    'auth.oauth.backToLogin',
  ] as const

  const webAppKeys = [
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

  const homeKeys = [
    'home.messages.stopResponse',
  ] as const

  it('all supported locales have complete oauth contract keys', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const t = makeT(locale)
      for (const key of oauthKeys) {
        const value = t(key)
        expect(typeof value).toBe('string')
        expect(value).not.toBe('')
        expect(value).not.toBe(key.replace('.', '_'))
      }
    }
  })

  it('all supported locales have complete webApp contract keys', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const t = makeT(locale)
      for (const key of webAppKeys) {
        const value = t(key)
        expect(typeof value).toBe('string')
        expect(value).not.toBe('')
      }
    }
  })

  it('all supported locales have home.messages.stopResponse', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const t = makeT(locale)
      const value = t('home.messages.stopResponse')
      expect(typeof value).toBe('string')
      expect(value).not.toBe('')
    }
  })

  it('oauth keys are never raw placeholder strings in any locale', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const t = makeT(locale)
      expect(t('auth.oauth.authorizeFailed', { error: 'test' })).not.toBe('authorizeFailed')
      expect(t('auth.oauth.noCode')).not.toBe('noCode')
      expect(t('auth.oauth.authorizeLoginFailed')).not.toBe('authorizeLoginFailed')
      expect(t('auth.oauth.loggingIn')).not.toBe('loggingIn')
      expect(t('auth.oauth.backToLogin')).not.toBe('backToLogin')
    }
  })

  it('webApp keys are never raw placeholder strings in any locale', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const t = makeT(locale)
      expect(t('webApp.newConversation')).not.toBe('newConversation')
      expect(t('webApp.pin')).not.toBe('pin')
      expect(t('webApp.unpin')).not.toBe('unpin')
      expect(t('webApp.rename')).not.toBe('rename')
      expect(t('webApp.delete')).not.toBe('delete')
    }
  })

  it('English auth.oauth values carry real business meaning', () => {
    const t = makeT('en-US')
    const authorizeFailed = t('auth.oauth.authorizeFailed', { error: 'access_denied' })
    expect(authorizeFailed).toContain('Authorization failed')

    const noCode = t('auth.oauth.noCode')
    expect(noCode).toContain('code')
    expect(noCode.toLowerCase()).not.toBe('nocode')

    const loggingIn = t('auth.oauth.loggingIn')
    expect(loggingIn.toLowerCase()).toMatch(/signing in|logging in|connecting/)
    expect(loggingIn.toLowerCase()).not.toBe('loggingin')

    const backToLogin = t('auth.oauth.backToLogin')
    expect(backToLogin).toContain('Back')
    expect(backToLogin).toContain('login')
  })

  it('English webApp values carry real business meaning', () => {
    const t = makeT('en-US')
    expect(t('webApp.newConversation').toLowerCase()).toContain('new conversation')
    expect(t('webApp.pin')).toBe('Pin')
    expect(t('webApp.unpin')).toBe('Unpin')
    expect(t('webApp.delete')).toBe('Delete')
    expect(t('webApp.emptyPinned')).toContain('pinned')
  })

  it('stopResponse exists with a real translation in every locale', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const t = makeT(locale)
      const value = t('home.messages.stopResponse')
      expect(typeof value).toBe('string')
      expect(value).not.toBe('')
    }
  })

  it('no locale has missing contract keys', () => {
    const allKeys = [...oauthKeys, ...webAppKeys, ...homeKeys]
    for (const locale of SUPPORTED_LOCALES) {
      const t = makeT(locale)
      const missing = allKeys.filter((key) => t(key) === key.replace(/\./g, '_'))
      expect(missing).toHaveLength(0)
    }
  })

  it('every contract key resolves to a non-empty string in all locales', () => {
    const baseKeys = [
      ...oauthKeys,
      ...webAppKeys,
      ...homeKeys,
      'common.requestErrors.network_error',
      'common.requestErrors.bad_request',
      'auth.login',
      'auth.register',
    ]
    for (const locale of SUPPORTED_LOCALES) {
      const t = makeT(locale)
      for (const key of baseKeys) {
        expect(t(key)).toBeTypeOf('string')
        expect(t(key).length).toBeGreaterThan(0)
      }
    }
  })
})
