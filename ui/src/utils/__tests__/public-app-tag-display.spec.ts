import { describe, expect, it } from 'vitest'
import { SUPPORTED_LOCALES, type AppLocale } from '@/i18n/locale'
import { getPublicAppTagDisplayName } from '@/utils/public-app-tag-display'

const cases: [AppLocale, string][] = [
  ['zh-CN', '编程助手'],
  ['en-US', 'Coding'],
  ['zh-TW', '程式設計助手'],
  ['pt-BR', 'Programação'],
  ['ja-JP', 'プログラミング'],
  ['de-DE', 'Programmierung'],
  ['ko-KR', '코딩'],
]

const knownIds = [
  'general', 'writing', 'coding', 'business', 'education', 'entertainment',
  'productivity', 'customer_service', 'data_analysis', 'translation',
  'marketing', 'research', 'other',
]

describe('public app tag localization', () => {
  it.each(cases)('localizes built-in coding tags in %s', (locale, expected) => {
    expect(getPublicAppTagDisplayName({ id: 'coding', name: '编程助手' }, locale)).toBe(expected)
  })

  it.each(SUPPORTED_LOCALES)('covers every built-in tag and preserves custom labels in %s', (locale) => {
    for (const id of knownIds) {
      const label = getPublicAppTagDisplayName({ id, name: '' }, locale)
      expect(label.trim().length).toBeGreaterThan(0)
    }
    expect(getPublicAppTagDisplayName({ id: 'custom_tag', name: 'Custom label' }, locale)).toBe('Custom label')
    expect(getPublicAppTagDisplayName({ id: 'constructor', name: 'Custom label' }, locale)).toBe('Custom label')
  })
})
