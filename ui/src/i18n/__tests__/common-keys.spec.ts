import { describe, expect, it } from 'vitest'

import { createTestI18n } from '@/i18n'
import { SUPPORTED_LOCALES, type AppLocale } from '@/i18n/locale'

const keys = [
  'common.conversation.renameFailed',
  'workflowEditor.inputData',
  'space.tools.loadFailed',
  'space.tools.edit',
  'space.tools.parameters',
  'space.mcp.aiDescriptionRequired',
  'appStudio.shell.loadGraphFailed',
]

const cases: [AppLocale, string][] = SUPPORTED_LOCALES.flatMap((locale) =>
  keys.map((key): [AppLocale, string] => [locale, key]),
)

describe('i18n keys rendered by chat, workflow and space pages', () => {
  it.each(cases)('resolves %s for %s without fallback', (locale, key) => {
    const i18n = createTestI18n(locale)
    expect(i18n.global.te(key, locale)).toBe(true)
    const message = i18n.global.t(key)
    expect(message).not.toBe(key)
    expect(message.trim().length).toBeGreaterThan(0)
  })
})

describe('shared component message interpolation', () => {
  it.each(SUPPORTED_LOCALES)('renders named values in %s', (locale) => {
    const { global } = createTestI18n(locale)
    const cases = [
      ['componentUi.nameRequired', { name: 'OpenAgent' }, 'OpenAgent'],
      ['componentUi.errorCount', { count: 7 }, '7'],
      ['componentUi.lineNumber', { line: 12 }, '12'],
      ['componentUi.functionRule', { code: 'main(params)' }, 'main(params)'],
    ] as const
    for (const [key, params, expected] of cases) {
      expect(global.te(key, locale)).toBe(true)
      expect(global.t(key, params)).toContain(expected)
    }
  })
})
